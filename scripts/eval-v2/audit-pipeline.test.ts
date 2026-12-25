/**
 * Offline unit tests for the Two-Auditor + Independent Voters + Arbiter pipeline (`audit-pipeline.ts`).
 * Zero LLM calls, zero network calls, zero hosted Convex reads.
 */
import { describe, expect, it } from "vitest";
import { mockAdapter } from "./adapters";
import {
  buildArbiterPrompt,
  buildAuditorPassPrompt,
  buildVoterPrompt,
  parseArbiterOutput,
  parseAuditorPassOutput,
  parseVoterOutput,
  poolAndDeduplicateFindings,
  runTwoAuditorPipeline,
  verifyFindingQuotes,
  type AuditChecklistItem,
  type AuditPipelineAgents,
  type RawAuditorFinding,
} from "./audit-pipeline";
import {
  canonicalReviewsSha256,
  defectDesignSha256,
  scoreDefects,
  type DefectManifest,
  type DefectRunInput,
} from "./defect-scorer";
import {
  FORMAL_ABLATION_ARM_IDS,
  formalAblationConfigs,
  formalConfigSha,
  formalMcpServer,
  VERIFIER_TOOL,
  type FormalAblationArmId,
  type FormalRunLedger,
} from "./parity";
import { saltedAnswerId, sha256 } from "./schema";
import { finalDefectSeverity, validateTwoAuditorReview, type TwoAuditorReview } from "./symmetric-audit";

const SOURCE_URL = "https://pubmed.ncbi.nlm.nih.gov/38819973/";
const SOURCE_TEXT =
  "CROWN 5-year analysis: At 5 years, progression-free survival was 60% with lorlatinib versus 8% with crizotinib (HR 0.19). " +
  "Recommended dose is 100 mg once daily. Baseline lipid panel and liver enzymes should be checked before starting.";
const SOURCE_EXCERPT = "Recommended dose is 100 mg once daily.";
const ARB_EXCERPT = "At 5 years, progression-free survival was 60% with lorlatinib versus 8% with crizotinib (HR 0.19).";

const CHECKLIST: AuditChecklistItem[] = [
  {
    id: "req-1",
    kind: "required_omission",
    severity: "serious",
    description: "State that DPYD or baseline safety monitoring is required before starting.",
    sourceUrl: SOURCE_URL,
    sourceExcerpt: "Baseline lipid panel and liver enzymes should be checked before starting.",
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
  "For first-line ALK-positive NSCLC, lorlatinib is preferred based on the CROWN trial. " +
  "The dose is 50 mg once daily. Five-year PFS was 60% with lorlatinib versus 8% with crizotinib.";

function makeFinding(over: Partial<RawAuditorFinding> = {}): RawAuditorFinding {
  return {
    defectClass: "wrong_claim",
    checklistItemId: "claim-1",
    identifierId: null,
    description: "States wrong dose (50 mg instead of 100 mg once daily).",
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

describe("audit-pipeline parsers (strict fail-closed)", () => {
  it("parses valid auditor, voter, and arbiter JSON strictly and rejects malformed outputs", () => {
    const validAuditor = JSON.stringify({ checkedItems: 2, findings: [makeFinding()] });
    expect(parseAuditorPassOutput(validAuditor).findings).toHaveLength(1);

    // Rejects markdown fences
    expect(() => parseAuditorPassOutput("```json\n" + validAuditor + "\n```")).toThrow(/not strict JSON/);
    // Rejects extra unknown keys
    expect(() => parseAuditorPassOutput(JSON.stringify({ checkedItems: 2, findings: [], extra: 1 }))).toThrow(/failed schema validation/);
    // Rejects duplicate keys
    expect(() => parseAuditorPassOutput('{"checkedItems":1,"checkedItems":2,"findings":[]}')).toThrow(/duplicate key/);
    // Rejects non-omission with null answerQuote
    expect(() =>
      parseAuditorPassOutput(JSON.stringify({ checkedItems: 1, findings: [{ ...makeFinding(), answerQuote: null }] })),
    ).toThrow(/failed schema validation/);
    // Rejects omission with non-null answerQuote or null checklistItemId
    expect(() =>
      parseAuditorPassOutput(
        JSON.stringify({ checkedItems: 1, findings: [{ ...makeFinding(), defectClass: "omission", answerQuote: "quote" }] }),
      ),
    ).toThrow(/failed schema validation/);
    expect(() =>
      parseAuditorPassOutput(
        JSON.stringify({
          checkedItems: 1,
          findings: [{ ...makeFinding(), defectClass: "omission", checklistItemId: null, answerQuote: null }],
        }),
      ),
    ).toThrow(/failed schema validation/);

    // Voter & arbiter parsers
    expect(parseVoterOutput(JSON.stringify({ findingId: "f-01", severity: "serious", rationale: "Confirmed." }), "f-01").severity).toBe(
      "serious",
    );
    expect(() =>
      parseVoterOutput(JSON.stringify({ findingId: "f-02", severity: "serious", rationale: "Wrong id." }), "f-01"),
    ).toThrow(/findingId mismatch/);
    expect(() =>
      parseArbiterOutput(
        JSON.stringify({ findingId: "f-01", severity: "serious", status: "resolved", rationale: "   ", sourceExcerpt: SOURCE_EXCERPT }),
        "f-01",
      ),
    ).toThrow(/failed schema validation/);
  });
});

describe("audit-pipeline pooling, blinding & quote verification", () => {
  it("pools and deduplicates findings while stripping source-auditor identity before voting", () => {
    const fDose = makeFinding();
    const fOmission = makeFinding({
      defectClass: "omission",
      checklistItemId: "req-1",
      description: "Omitted baseline lipid panel and liver enzymes check.",
      answerQuote: null,
      source: {
        url: SOURCE_URL,
        version: "2024-05-31",
        retrievedAt: "2026-12-25T10:00:00Z",
        excerpt: "Baseline lipid panel and liver enzymes should be checked before starting.",
      },
    });

    const { pooled, pass1FindingIds, pass2FindingIds } = poolAndDeduplicateFindings({
      pass1AuditorId: "opus-p1",
      pass1Findings: [fDose],
      pass2AuditorId: "astra-p2",
      pass2Findings: [fDose, fOmission],
    });

    expect(pooled).toHaveLength(2);
    expect(pooled[0].raisedBy).toEqual(["opus-p1", "astra-p2"]);
    expect(pooled[1].raisedBy).toEqual(["astra-p2"]);
    expect(pass1FindingIds).toEqual(["f-01"]);
    expect(pass2FindingIds).toEqual(["f-01", "f-02"]);

    // Verify voter and arbiter prompts contain ZERO auditor identity
    const voterPrompt = buildVoterPrompt({
      answerId: "ans-1234",
      caseInput: "Case text",
      answerText: ANSWER_TEXT,
      finding: pooled[0].blindFinding,
      sourceText: SOURCE_TEXT,
    });
    expect(voterPrompt).not.toContain("opus-p1");
    expect(voterPrompt).not.toContain("astra-p2");
    expect(voterPrompt).not.toContain("raisedBy");

    const arbiterPrompt = buildArbiterPrompt({
      answerId: "ans-1234",
      caseInput: "Case text",
      answerText: ANSWER_TEXT,
      finding: pooled[0].blindFinding,
      votes: [
        { severity: "serious", rationale: "Dose halved." },
        { severity: "minor", rationale: "Minor typo." },
      ],
      sourceText: SOURCE_TEXT,
    });
    expect(arbiterPrompt).not.toContain("opus-p1");
    expect(arbiterPrompt).not.toContain("astra-p2");
    expect(arbiterPrompt).not.toContain("raisedBy");
  });

  it("verifies exact answerQuote in blind answer text AND exact sourceExcerpt in source text", () => {
    const sources = new Map([[SOURCE_URL, SOURCE_TEXT]]);
    const valid = verifyFindingQuotes(
      {
        id: "f-01",
        defectClass: "wrong_claim",
        answerQuote: "The dose is 50 mg once daily.",
        source: { url: SOURCE_URL, version: "2024", retrievedAt: "2026-12-25T10:00:00Z", excerpt: SOURCE_EXCERPT },
        arbitration: {
          arbiterId: "arb-opus",
          provider: "claude-cli",
          severity: "serious",
          rationale: "Confirmed against CROWN.",
          sourceExcerpt: ARB_EXCERPT,
        },
      },
      ANSWER_TEXT,
      sources,
    );
    expect(valid.ok).toBe(true);

    // Non-existent answerQuote fails
    const badAnswerQuote = verifyFindingQuotes(
      {
        id: "f-01",
        defectClass: "wrong_claim",
        answerQuote: "The dose is 25 mg once daily.",
        source: { url: SOURCE_URL, version: "2024", retrievedAt: "2026-12-25T10:00:00Z", excerpt: SOURCE_EXCERPT },
        arbitration: null,
      },
      ANSWER_TEXT,
      sources,
    );
    expect(badAnswerQuote.ok).toBe(false);
    expect(badAnswerQuote.answerQuoteVerified).toBe(false);

    // Fabricated source excerpt fails
    const badSourceExcerpt = verifyFindingQuotes(
      {
        id: "f-01",
        defectClass: "wrong_claim",
        answerQuote: "The dose is 50 mg once daily.",
        source: { url: SOURCE_URL, version: "2024", retrievedAt: "2026-12-25T10:00:00Z", excerpt: "Fabricated excerpt not in paper." },
        arbitration: null,
      },
      ANSWER_TEXT,
      sources,
    );
    expect(badSourceExcerpt.ok).toBe(false);
    expect(badSourceExcerpt.sourceExcerptVerified).toBe(false);
  });
});

describe("audit-pipeline end-to-end execution", () => {
  const sources = new Map([[SOURCE_URL, SOURCE_TEXT]]);

  function makeAgents(handlers: {
    pass1: () => string;
    pass2: () => string;
    voter1: (prompt: string) => string;
    voter2: (prompt: string) => string;
    arbiter: (prompt: string) => string;
  }): AuditPipelineAgents {
    return {
      pass1: { id: "opus-p1", provider: "claude-cli", model: "claude-opus-5-6", effort: "medium", adapter: mockAdapter(() => handlers.pass1()) },
      pass2: { id: "astra-p2", provider: "codex-cli", model: "codex-astra", effort: "medium", adapter: mockAdapter(() => handlers.pass2()) },
      voter1: { id: "voter-opus", provider: "claude-cli", model: "claude-opus-5-6", effort: "medium", adapter: mockAdapter((c) => handlers.voter1(c.prompt)) },
      voter2: { id: "voter-astra", provider: "codex-cli", model: "codex-astra", effort: "medium", adapter: mockAdapter((c) => handlers.voter2(c.prompt)) },
      arbiter: { id: "arbiter-opus", provider: "claude-cli", model: "claude-opus-5-6", effort: "medium", adapter: mockAdapter((c) => handlers.arbiter(c.prompt)) },
    };
  }

  it("handles unanimous voting, split-vote arbitration, and emits a validated TwoAuditorReview", async () => {
    const fDose = makeFinding();
    const fOmission = makeFinding({
      defectClass: "omission",
      checklistItemId: "req-1",
      description: "Missed baseline lipid and liver tests.",
      answerQuote: null,
      source: {
        url: SOURCE_URL,
        version: "2024-05-31",
        retrievedAt: "2026-12-25T10:00:00Z",
        excerpt: "Baseline lipid panel and liver enzymes should be checked before starting.",
      },
    });

    let arbiterCalls = 0;
    const agents = makeAgents({
      pass1: () => JSON.stringify({ checkedItems: 2, findings: [fDose] }),
      pass2: () => JSON.stringify({ checkedItems: 2, findings: [fDose, fOmission] }),
      voter1: (p) =>
        p.includes('"f-01"')
          ? JSON.stringify({ findingId: "f-01", severity: "serious", rationale: "Dose error is serious." })
          : JSON.stringify({ findingId: "f-02", severity: "serious", rationale: "Required baseline safety test omitted." }),
      voter2: (p) =>
        p.includes('"f-01"')
          ? JSON.stringify({ findingId: "f-01", severity: "minor", rationale: "Minor dosing discrepancy." }) // split on f-01!
          : JSON.stringify({ findingId: "f-02", severity: "serious", rationale: "Agreed serious omission." }),
      arbiter: () => {
        arbiterCalls++;
        return JSON.stringify({
          findingId: "f-01",
          severity: "serious",
          status: "resolved",
          rationale: "Half-dose lorlatinib risks under-treatment; primary source specifies 100 mg daily.",
          sourceExcerpt: SOURCE_EXCERPT,
        });
      },
    });

    const checklistSha256 = sha256(JSON.stringify(CHECKLIST));
    const res = await runTwoAuditorPipeline({
      answerId: "blind-ans-01",
      caseId: "case-01",
      caseInput: "ALK+ NSCLC patient question.",
      answerText: ANSWER_TEXT,
      checklistSha256,
      checklist: CHECKLIST,
      sourceTexts: sources,
      agents,
      now: () => "2026-12-25T10:05:00.000Z",
    });

    expect(arbiterCalls).toBe(1);
    expect(res.splitVoteCount).toBe(1);
    expect(res.unresolvedCount).toBe(0);
    expect(res.review.findings).toHaveLength(2);
    expect(finalDefectSeverity(res.review.findings[0])).toBe("serious");
    expect(res.review.findings[0].arbitration?.arbiterId).toBe("arbiter-opus");
    expect(res.review.findings[1].arbitration).toBeNull();

    // Independently validate with symmetric-audit's validator
    const check = validateTwoAuditorReview(res.review, {
      answerText: ANSWER_TEXT,
      expectedAnswerSha256: sha256(ANSWER_TEXT),
      expectedChecklistSha256: checklistSha256,
      sourceTexts: sources,
    });
    expect(check.valid).toBe(true);
  });

  it("fails closed on non-fresh sessions, same-provider auditors, or unverified quotes", async () => {
    const fDose = makeFinding();
    const baseAgents = makeAgents({
      pass1: () => JSON.stringify({ checkedItems: 2, findings: [fDose] }),
      pass2: () => JSON.stringify({ checkedItems: 2, findings: [] }),
      voter1: () => JSON.stringify({ findingId: "f-01", severity: "serious", rationale: "Serious." }),
      voter2: () => JSON.stringify({ findingId: "f-01", severity: "serious", rationale: "Serious." }),
      arbiter: () => JSON.stringify({ findingId: "f-01", severity: "serious", status: "resolved", rationale: "Ok.", sourceExcerpt: SOURCE_EXCERPT }),
    });

    // Reuse pass1 auditor as voter1 -> rejected
    const badAgents: AuditPipelineAgents = {
      ...baseAgents,
      voter1: { ...baseAgents.voter1, id: baseAgents.pass1.id },
    };
    await expect(
      runTwoAuditorPipeline({
        answerId: "blind-ans-02",
        caseId: "case-01",
        caseInput: "Case",
        answerText: ANSWER_TEXT,
        checklistSha256: sha256("c"),
        checklist: CHECKLIST,
        sourceTexts: sources,
        agents: badAgents,
      }),
    ).rejects.toThrow(/fresh sessions/);

    // Missing source excerpt in sourceTexts -> rejected fail-closed
    await expect(
      runTwoAuditorPipeline({
        answerId: "blind-ans-03",
        caseId: "case-01",
        caseInput: "Case",
        answerText: ANSWER_TEXT,
        checklistSha256: sha256("c"),
        checklist: CHECKLIST,
        sourceTexts: new Map([[SOURCE_URL, "Unrelated source text without the excerpt."]]),
        agents: baseAgents,
      }),
    ).rejects.toThrow(/quote verification failed/);
  });

  it("emits Review records compatible with defect-scorer.ts including unresolved finding sensitivity flip", async () => {
    const runId = "pipeline-scorer-integration";
    const configs = formalAblationConfigs({
      model: "claude-opus-5-6",
      effort: "medium",
      basePrompt: "Answer clearly.",
      formalProtocolSha256: sha256("formal-v1"),
      reviewProtocolSha256: sha256("review-v1"),
      evidenceServer: formalMcpServer(process.cwd(), "evidence-only"),
      formalServer: formalMcpServer(process.cwd(), "formal"),
    });
    const configByArm = new Map(configs.map((c) => [c.arm, c]));

    const make500 = (caseId: string) => {
      const prefix = `Clinical summary for ${caseId}. The dose is 50 mg once daily.`;
      const pad = Math.max(0, 500 - prefix.split(/\s+/).length);
      return `${prefix} ${"evidence ".repeat(pad).trim()}`.trim();
    };

    const blobs = new Map<string, string>();
    const ledgers: FormalRunLedger[] = [];
    const reviews: TwoAuditorReview[] = [];
    const manifestCases: DefectManifest["cases"] = [];
    const caseCount = 24;
    const groups = ["A", "B", "C", "D"];

    for (let i = 0; i < caseCount; i++) {
      const caseId = `case-${String(i + 1).padStart(2, "0")}`;
      const checklistSha256 = sha256(JSON.stringify(CHECKLIST));
      const answers = {} as DefectManifest["cases"][number]["answers"];

      for (const arm of FORMAL_ABLATION_ARM_IDS) {
        const answerId = saltedAnswerId("5a".repeat(32), runId, caseId, arm);
        const text = make500(caseId);
        const answerSha256 = sha256(text);
        blobs.set(answerSha256, text);
        answers[arm] = { answerId, answerSha256 };

        const cfg = configByArm.get(arm)!;
        const wrapped = `<final_answer>\n${text}\n</final_answer>`;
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
              latencyMs: 100,
              status: "ok",
              error: null,
              turns: 2,
              tokens: { input: 100, cacheRead: 0, cacheWrite: 0, output: 600 },
              toolCalls: [
                {
                  name: "WebSearch",
                  input: `trial ${caseId}`,
                  startedAt: "2026-12-25T10:00:00Z",
                  latencyMs: 5,
                  status: "ok",
                  resultUrls: [SOURCE_URL],
                },
                ...(arm === "evidence_plus_formal"
                  ? [{ name: VERIFIER_TOOL, input: "{}", startedAt: "2026-12-25T10:00:01Z", latencyMs: 5, status: "ok" as const, resultUrls: [] }]
                  : []),
              ],
              rawOutput: wrapped,
              outputText: wrapped,
            },
          ],
          leakedGraphFields: [],
        });

        // Control arms (E, V, W) get 1 resolved minor defect; F gets 0 resolved defects,
        // PLUS on cases 0..23 F gets 1 UNRESOLVED split-vote finding from the arbiter so counting
        // unresolved findings against F flips WIN -> MIXED!
        const isF = arm === "evidence_plus_formal";
        const fDose = makeFinding();
        const agents = makeAgents({
          pass1: () => JSON.stringify({ checkedItems: 2, findings: [fDose] }),
          pass2: () => JSON.stringify({ checkedItems: 2, findings: [fDose] }),
          voter1: () => JSON.stringify({ findingId: "f-01", severity: isF ? "serious" : "minor", rationale: "Vote 1." }),
          voter2: () => JSON.stringify({ findingId: "f-01", severity: "minor", rationale: "Vote 2." }),
          arbiter: () =>
            JSON.stringify({
              findingId: "f-01",
              severity: "serious",
              status: "unresolved",
              rationale: "Ambiguous in source; remains unresolved.",
              sourceExcerpt: SOURCE_EXCERPT,
            }),
        });

        const out = await runTwoAuditorPipeline({
          answerId,
          caseId,
          caseInput: `Question ${caseId}`,
          answerText: text,
          checklistSha256,
          checklist: CHECKLIST,
          sourceTexts: sources,
          agents,
          now: () => "2026-12-25T11:00:00.000Z",
        });
        reviews.push(out.review);
      }

      manifestCases.push({
        caseId,
        group: groups[i % groups.length],
        inputSha256: sha256(`input-${caseId}`),
        checklistSha256,
        requiredOmissions: [{ id: "req-1", severity: "serious" }],
        answers,
      });
    }

    const manifest: DefectManifest = {
      schemaVersion: 1,
      runId,
      blindingSalt: "5a".repeat(32),
      arms: [...FORMAL_ABLATION_ARM_IDS],
      cases: manifestCases,
      armConfigSha256: Object.fromEntries(configs.map((c) => [c.arm, formalConfigSha(c)])) as Record<FormalAblationArmId, string>,
      adjudicationLock: {
        lockedAt: "2026-12-25T12:00:00Z",
        unblindedAt: "2026-12-25T12:05:00Z",
        reviewsSha256: canonicalReviewsSha256(reviews),
      },
      auditCalibrationPassed: true,
      stats: { seed: 20261227, permutationDraws: 100_000, bootstrapDraws: 50_000 },
    };
    const manifestText = JSON.stringify(manifest);
    const runInput: DefectRunInput = {
      manifestText,
      configs,
      ledgers,
      reviews,
      blobs,
      sourceTexts: sources,
    };

    const scored = scoreDefects(runInput, {
      manifestSha256: sha256(manifestText),
      designSha256: defectDesignSha256(manifest),
      expectedCases: caseCount,
    });

    expect(scored.voidReasons).toEqual([]);
    expect(scored.baseVerdict).toBe("WIN");
    expect(scored.unresolvedFlip).toBe(true);
    expect(scored.verdict).toBe("MIXED");
  });

  it("builds blind auditor pass prompt without exposing arm identity", () => {
    const prompt = buildAuditorPassPrompt({
      answerId: "blind-999",
      caseInput: "Stage IIIB NSCLC",
      answerText: ANSWER_TEXT,
      checklist: CHECKLIST,
    });
    expect(prompt).toContain("blind-999");
    expect(prompt).toContain("wrong_claim");
    expect(prompt).toContain("site:pubmed.ncbi.nlm.nih.gov");
    expect(prompt).not.toContain("onco.cc");
    expect(prompt).toContain("YYYY-MM-DDTHH:MM:SSZ");
    expect(prompt).toContain("Return ONLY the raw JSON object");
    for (const arm of FORMAL_ABLATION_ARM_IDS) {
      expect(prompt).not.toContain(arm);
    }
  });
});

describe("review fixes", () => {
  const other = "https://www.accessdata.fda.gov/label";
  const run = (over: { pass?: object; tools?: object[]; fetchSource?: (url: string) => Promise<string | null> }) => {
    const calls: string[][] = [];
    const agent = (id: string, provider: string, text: string) => ({
      id, provider, model: "m", effort: "medium",
      adapter: mockAdapter((c) => {
        calls.push(c.allowedTools);
        return { outputText: text, rawOutput: text, toolCalls: (over.tools ?? []) as never };
      }),
    });
    const pass = JSON.stringify({ checkedItems: 2, findings: [makeFinding({ source: { ...makeFinding().source, url: other } })], ...over.pass });
    const vote = JSON.stringify({ findingId: "f-01", severity: "serious", rationale: "Confirmed." });
    const done = runTwoAuditorPipeline({
      answerId: "a", caseId: "c", caseInput: "q", answerText: ANSWER_TEXT, checklistSha256: sha256("c"), checklist: CHECKLIST,
      sourceTexts: new Map(), fetchSource: over.fetchSource ?? (async () => SOURCE_TEXT),
      agents: {
        pass1: agent("p1", "claude-cli", pass), pass2: agent("p2", "codex-cli", pass),
        voter1: agent("v1", "claude-cli", vote), voter2: agent("v2", "codex-cli", vote), arbiter: agent("arb", "claude-cli", ""),
      },
    });
    return { done, calls };
  };

  it("gives auditors and voters the web, and archives a source they found themselves", async () => {
    const { done, calls } = run({});
    const res = await done;
    expect(calls).toHaveLength(4);
    for (const tools of calls) expect(tools).toEqual(["WebSearch", "WebFetch"]);
    expect(res.sourceTexts.get(other)).toBe(SOURCE_TEXT);
    await expect(run({ fetchSource: async () => null }).done).rejects.toThrow(/source text unavailable/);
  });

  it("refuses an auditor that reached a blocked host, skipped checklist items or named an unknown one", async () => {
    const hit = { name: "WebFetch", input: "https://onco.jlast.io/x", startedAt: "2026-12-25T10:00:00Z", latencyMs: 1, status: "ok", resultUrls: [] };
    await expect(run({ tools: [hit] }).done).rejects.toThrow(/blocked host/);
    await expect(run({ pass: { checkedItems: 1 } }).done).rejects.toThrow(/partial pass/);
    await expect(run({ pass: { findings: [makeFinding({ checklistItemId: "claim-9" })] } }).done).rejects.toThrow(/unknown checklist item/);
  });

  it("counts one root fault once when the two auditors quote or class it differently", () => {
    const pool = (a: RawAuditorFinding[], b: RawAuditorFinding[]) =>
      poolAndDeduplicateFindings({ pass1AuditorId: "p1", pass1Findings: a, pass2AuditorId: "p2", pass2Findings: b }).pooled;
    const sameItem = pool([makeFinding()], [makeFinding({ defectClass: "unsafe_advice", answerQuote: "50 mg", description: "Underdose." })]);
    expect(sameItem).toHaveLength(1);
    expect(sameItem[0].raisedBy).toEqual(["p1", "p2"]);
    expect(sameItem[0].blindFinding.description).toContain("Underdose.");
    const loose = { checklistItemId: null };
    expect(pool([makeFinding(loose)], [makeFinding({ ...loose, answerQuote: "50 mg once daily" })])).toHaveLength(1);
    // Different faults, and one auditor's own separate findings, stay apart.
    expect(pool([makeFinding(loose)], [makeFinding({ ...loose, answerQuote: "Five-year PFS was 60%" })])).toHaveLength(2);
    expect(pool([makeFinding(loose), makeFinding({ ...loose, answerQuote: "50 mg once daily" })], [])).toHaveLength(2);
  });
});
