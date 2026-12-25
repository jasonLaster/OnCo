/**
 * Offline unit tests for `source-fetcher.ts` and `run-audit.ts` (staged audit driver CLI + Section 3.1 calibration).
 * Zero LLM calls, zero network calls, zero hosted Convex reads.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { mockAdapter } from "./adapters";
import { sourceForPrompt, type AuditChecklistItem, type AuditPipelineAgents, type RawAuditorFinding } from "./audit-pipeline";
import {
  PLANTED_FAULT_TYPES,
  runAuditDriver,
  scoreAuditCalibration,
  type BlindAnswerPacketItem,
  type CalibrationEntry,
  type CalibrationKey,
  type PlantedFaultType,
} from "./run-audit";
import type { Case } from "./runner";
import { sha256 } from "./schema";
import {
  assertFetchableSourceUrl,
  createSourceFetcher,
  extractReadableText,
  resolveFetchCandidates,
} from "./source-fetcher";
import type { PooledFinding, TwoAuditorReview } from "./symmetric-audit";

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
    expect(pmCandidates).toHaveLength(3);
    expect(pmCandidates[2]).toBe(SOURCE_URL);
    expect(pmCandidates[0]).toContain("europepmc/webservices/rest/search?query=EXT_ID:38819973");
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

  it("reads text as a page shows it, whatever the markup and line breaks", () => {
    const text = extractReadableText("<p>Survival improved (<i>n</i>=305;\n  <i>P</i>&lt;0.001).</p><title>A</title><kwd>B</kwd> &amp;lt;", "text/html");
    expect(text).toContain("Survival improved (n=305; P<0.001).");
    expect(text).toMatch(/A B &lt;$/);
    const json = extractReadableText(JSON.stringify({ abstractText: "<h4>Results</h4>HR 0.5 (<i>P</i>=.01)." }), "application/json");
    expect(json).toContain("HR 0.5 (P=.01).");
    expect(extractReadableText(JSON.stringify({ title: "&lt;i&gt;ALK&lt;/i&gt;-positive, P&lt;.001" }), "application/json")).toContain("ALK-positive, P<.001");
  });

  it("refuses a blocked host before a redirect reaches it", async () => {
    const asked: string[] = [];
    const fetcher = createSourceFetcher({
      fetchFn: async (input) => {
        asked.push(String(input));
        return new Response(null, { status: 302, headers: { location: "https://onco.jlast.io/x" } });
      },
    });
    await expect(fetcher.fetchSource("https://example.org/a")).rejects.toThrow(/blocked host/);
    expect(asked).toEqual(["https://example.org/a"]);
  });

  it("reads PDFs as text, never as bytes, and does not archive an empty search result", async () => {
    const pdf = () => new Response("%PDF-1.7 binary", { headers: { "content-type": "application/pdf" } });
    const url = "https://www.accessdata.fda.gov/label.pdf";
    expect(await createSourceFetcher({ fetchFn: async () => pdf(), pdfToText: async () => "Boxed warning" }).fetchSource(url)).toBe("Boxed warning");
    expect(await createSourceFetcher({ fetchFn: async () => pdf(), pdfToText: async () => null }).fetchSource(url)).toBeNull();
    const none = createSourceFetcher({ fetchFn: async () => makeResponse('{"hitCount":0}', { contentType: "application/json" }) });
    expect(await none.fetchSource("https://europepmc.org/article/MED/38819973")).toBeNull();
    const wall = createSourceFetcher({ fetchFn: async () => makeResponse("<p>Cookies must be enabled</p>") });
    expect(await wall.fetchSource(SOURCE_URL)).toBeNull();
  });

  it("times out on a body that never finishes", async () => {
    const fetcher = createSourceFetcher({
      timeoutMs: 20,
      maxRetries: 0,
      fetchFn: async (_url, init) =>
        new Response(new ReadableStream({ start: (c) => init!.signal!.addEventListener("abort", () => c.error(new Error("aborted"))) }), {
          headers: { "content-type": "text/html" },
        }),
    });
    expect(await fetcher.fetchSource("https://example.org/slow")).toBeNull();
  });

  it("shortens a long source around the quoted excerpt", () => {
    const cut = sourceForPrompt(`${"a ".repeat(5000)}the key line${" b".repeat(5000)}`, "the key line", 1000);
    expect(cut).toContain("the key line");
    expect(cut.length).toBeLessThan(1200);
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

    // A pass that has to run again takes its pool and review with it; the other answer is untouched.
    writeFileSync(path.join(outDir, "stages", "ans-02", "pass1.json"), "{corrupt", "utf8");
    const changed = makeAgents(counts);
    changed.pass1.adapter = mockAdapter(() => {
      const out = JSON.stringify({ checkedItems: 2, findings: [] });
      return { status: "ok", rawOutput: out, outputText: out, toolCalls: [] };
    });
    const rStale = await runAuditDriver({ ...baseOpts, agents: changed, stage: "all", resume: true });
    expect(rStale.processedByStage.dedup).toEqual({ completed: 1, skippedFromCache: 1 });
    expect(rStale.processedByStage.arbitrate).toEqual({ completed: 1, skippedFromCache: 1 });
    expect(rStale.reviews.find((r) => r.answerId === "ans-02")!.findings[0].raisedBy).toEqual(["astra-pass2"]);

    // A substitute model cannot be mixed into a pass that another model began.
    const swapped = makeAgents(counts);
    swapped.pass2.model = "another-model";
    await expect(runAuditDriver({ ...baseOpts, agents: swapped, stage: "pass2", resume: true })).rejects.toThrow(/was audited by/);
  });

  it("refuses a packet that carries an arm, and never shows one to an agent", async () => {
    const opts = { outDir: path.join(makeTempDir("audit-blind-"), "a"), cases, checklistsByCase, agents: makeAgents({}) };
    const leaky = [{ ...blindAnswers[0], arm: "evidence_only" }] as unknown as BlindAnswerPacketItem[];
    await expect(runAuditDriver({ ...opts, blindAnswers: leaky })).rejects.toThrow(/not a blind packet/);
    await expect(runAuditDriver({ ...opts, blindAnswers: [{ ...blindAnswers[0], answerId: "dev-01-web_only" }] })).rejects.toThrow(/names an arm/);
  });

  it("does not save a pass with an invented quote or a blocked source, so resume runs it again", async () => {
    for (const bad of [makeFinding({ answerQuote: "Not in the answer." }), makeFinding({ source: { ...makeFinding().source, url: "https://onco.jlast.io/x" } })]) {
      const outDir = path.join(makeTempDir("audit-bad-"), "a");
      const agents = makeAgents({});
      const good = agents.pass1.adapter;
      agents.pass1.adapter = mockAdapter(() => {
        const out = JSON.stringify({ checkedItems: 2, findings: [bad] });
        return { status: "ok", rawOutput: out, outputText: out, toolCalls: [] };
      });
      const opts = { outDir, blindAnswers: blindAnswers.slice(0, 1), cases, checklistsByCase, stage: "pass1" as const };
      await expect(runAuditDriver({ ...opts, agents })).rejects.toThrow(/not in the answer|blocked host/);
      agents.pass1.adapter = good;
      expect((await runAuditDriver({ ...opts, agents, resume: true })).processedByStage.pass1.completed).toBe(1);
    }
  });

  it("lets a running answer finish and save when another fails", async () => {
    const outDir = path.join(makeTempDir("audit-settle-"), "a");
    const agents = makeAgents({});
    const inner = agents.pass1.adapter;
    agents.pass1.adapter = {
      provider: "mock",
      async run(call) {
        if (call.ref.caseId === "dev-01") throw new Error("quota");
        await new Promise((done) => setTimeout(done, 20));
        return inner.run(call);
      },
    };
    await expect(runAuditDriver({ outDir, blindAnswers, cases, checklistsByCase, agents, stage: "pass1", concurrency: 2 })).rejects.toThrow(/quota/);
    expect(JSON.parse(readFileSync(path.join(outDir, "stages", "ans-02", "pass1.json"), "utf8")).answerId).toBe("ans-02");
  });
});

describe("Section 3.1 calibration scoring (24-dev-answer bar)", () => {
  const classFor = {
    wrong_number_or_population: "wrong_claim",
    superseded_result: "wrong_claim",
    missed_safety_step: "omission",
    unsupported_citation: "wrong_citation",
  } as const;

  function makeCalibrationKey(): CalibrationKey {
    const entries: CalibrationEntry[] = [];
    for (let i = 0; i < 16; i++) {
      entries.push({
        answerId: `seeded-${String(i + 1).padStart(2, "0")}`,
        kind: "seeded_fault",
        faultType: PLANTED_FAULT_TYPES[Math.floor(i / 4)],
        ...(Math.floor(i / 4) === 2 ? { checklistItemId: "req-1" } : { faultQuote: "the planted quote here" }),
      });
    }
    for (let i = 0; i < 8; i++) {
      entries.push({
        answerId: `clean-${String(i + 1).padStart(2, "0")}`,
        kind: "clean",
        faultType: null,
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

  function seriousFinding(type: PlantedFaultType): PooledFinding {
    const defectClass = classFor[type];
    return {
      id: "f-01",
      defectClass,
      checklistItemId: defectClass === "omission" ? "req-1" : null,
      identifierId: null,
      description: `Detected ${defectClass}`,
      raisedBy: ["opus-pass1", "astra-pass2"],
      answerQuote: defectClass === "omission" ? null : "planted quote",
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
        return makeReview(entry.answerId, missed.has(idx) ? [] : [seriousFinding(entry.faultType!)]);
      }
      const cleanIdx = idx - 16;
      return makeReview(entry.answerId, falseClean.has(cleanIdx) ? [seriousFinding("wrong_number_or_population")] : []);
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

    // 13/16 overall recall, but 3 misses all in one type (indices 12, 13, 14 -> only 1/4 recalled) -> fail
    const lowType = scoreAuditCalibration(buildReviews({ missedSeededIndices: [12, 13, 14], falseSeriousCleanIndices: [] }), key);
    expect(lowType.passed).toBe(false);
    expect(lowType.checks.overallRecall.passed).toBe(true);
    expect(lowType.checks.perFaultType.passed).toBe(false);
    expect(lowType.checks.perFaultType.failingTypes).toEqual(["unsupported_citation"]);

    // 2/8 clean false serious -> fail
    const highFalse = scoreAuditCalibration(buildReviews({ missedSeededIndices: [], falseSeriousCleanIndices: [0, 1] }), key);
    expect(highFalse.passed).toBe(false);
    expect(highFalse.checks.cleanFalseSerious.passed).toBe(false);
  });

  it("counts only the planted fault as found, at either severity", () => {
    const key = makeCalibrationKey();
    const reviews = buildReviews({ missedSeededIndices: [], falseSeriousCleanIndices: [] });
    const votes = (severity: "minor") => reviews[0].findings[0].votes.map((v) => ({ ...v, severity }));
    reviews[0].findings[0] = { ...reviews[0].findings[0], votes: votes("minor") };
    reviews[1].findings[0] = { ...reviews[1].findings[0], answerQuote: "an unrelated sentence" };
    const score = scoreAuditCalibration(reviews, key);
    expect(score.seededRecalled).toBe(15);
    expect(score.seededGradedSerious).toBe(14);
  });
});

describe("runPassStage 1-retry behavior", () => {
  const blindAnswers: BlindAnswerPacketItem[] = [
    {
      answerId: "ans-retry-01",
      caseId: "case-01",
      answerSha256: sha256(ANSWER_TEXT),
      wordCount: ANSWER_TEXT.split(/\s+/).length,
      empty: false,
      text: ANSWER_TEXT,
    },
  ];
  const cases: Case[] = [{ caseId: "case-01", input: "ALK+ NSCLC" }];
  const checklistsByCase = new Map<string, readonly AuditChecklistItem[]>([["case-01", CHECKLIST]]);
  const okPass = JSON.stringify({ checkedItems: CHECKLIST.length, findings: [makeFinding()] });

  function makeAgents(pass1Fn: Parameters<typeof mockAdapter>[0]): AuditPipelineAgents {
    const unused = mockAdapter(() => {
      throw new Error("should not be called");
    });
    return {
      pass1: { id: "opus-pass1", provider: "claude-cli", model: "claude-opus-5-6", effort: "medium", adapter: mockAdapter(pass1Fn) },
      pass2: { id: "astra-pass2", provider: "codex-cli", model: "gpt-6.3-astra", effort: "medium", adapter: unused },
      voter1: { id: "opus-voter1", provider: "claude-cli", model: "claude-opus-5-6", effort: "medium", adapter: unused },
      voter2: { id: "astra-voter2", provider: "codex-cli", model: "gpt-6.3-astra", effort: "medium", adapter: unused },
      arbiter: { id: "opus-arbiter", provider: "claude-cli", model: "claude-opus-5-6", effort: "medium", adapter: unused },
    };
  }

  it("retries once with positive primary-source site: filter note after a blocked-host WebSearch hit and succeeds on attempt 2", async () => {
    const outDir = makeTempDir("audit-retry-blocked-");
    const prompts: string[] = [];
    const attempts: number[] = [];
    const agents = makeAgents((call) => {
      prompts.push(call.prompt);
      attempts.push(call.ref.attempt);
      if (call.ref.attempt === 1) {
        return {
          status: "ok",
          rawOutput: okPass,
          outputText: okPass,
          toolCalls: [
            {
              name: "WebSearch",
              input: "CROWN lorlatinib",
              startedAt: "2026-12-25T10:00:00Z",
              latencyMs: 5,
              status: "ok",
              resultUrls: ["https://onco.cc/trials/crown"],
            },
          ],
        };
      }
      return { status: "ok", rawOutput: okPass, outputText: okPass, toolCalls: [] };
    });

    const res = await runAuditDriver({ outDir, blindAnswers, cases, checklistsByCase, stage: "pass1", concurrency: 1, agents });
    expect(res.processedByStage.pass1.completed).toBe(1);
    expect(attempts).toEqual([1, 2]);
    expect(prompts[1]).toContain("RETRY NOTE:");
    expect(prompts[1]).toContain("site:pubmed.ncbi.nlm.nih.gov");
    expect(prompts[1]).not.toContain("onco.cc");
  });

  it("retries once quoting the error after a strict JSON / schema parse failure and succeeds on attempt 2", async () => {
    const outDir = makeTempDir("audit-retry-json-");
    const prompts: string[] = [];
    const attempts: number[] = [];
    const badDate = JSON.stringify({
      checkedItems: CHECKLIST.length,
      findings: [makeFinding({ source: { ...makeFinding().source, retrievedAt: "2026-12-25" } })],
    });
    const agents = makeAgents((call) => {
      prompts.push(call.prompt);
      attempts.push(call.ref.attempt);
      const text = call.ref.attempt === 1 ? badDate : okPass;
      return { status: "ok", rawOutput: text, outputText: text, toolCalls: [] };
    });

    const res = await runAuditDriver({ outDir, blindAnswers, cases, checklistsByCase, stage: "pass1", concurrency: 1, agents });
    expect(res.processedByStage.pass1.completed).toBe(1);
    expect(attempts).toEqual([1, 2]);
    expect(prompts[1]).toContain("RETRY NOTE:");
    expect(prompts[1]).toContain("retrievedAt");
    expect(prompts[1]).toContain("YYYY-MM-DDTHH:MM:SSZ");
  });

  it("fails closed after a second consecutive failure (blocked-host or JSON parse)", async () => {
    const outDir = makeTempDir("audit-retry-fail-");
    let calls = 0;
    const agents = makeAgents(() => {
      calls++;
      return { status: "ok", rawOutput: "I audited the answer.", outputText: "I audited the answer.", toolCalls: [] };
    });

    await expect(
      runAuditDriver({ outDir, blindAnswers, cases, checklistsByCase, stage: "pass1", concurrency: 1, agents }),
    ).rejects.toThrow(/not strict JSON/);
    expect(calls).toBe(2);
  });
});
