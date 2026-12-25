/** Offline tests for Eval v2 blinding, arm parity and the symmetric audit. No model or network calls. */
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  armGuessTest, blindingGate, checkFormat, extractFinalAnswer, matchedLengthControl, normalizeFormat, wordCount,
} from "./blinding";
import {
  ablationConfigs, checkLedger, checkRuns, configSha, latencyByArm, mentionsBlockedHost, preflight,
  type ArmConfig, type ArmId, type RunLedger,
} from "./parity";
import { assertSafetyCleared, checklistSha, identifiersIn, validateAudit, type AuditedAnswer, type Checklist, type Review } from "./symmetric-audit";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const wrap = (s: string) => `<final_answer>\n${s}\n</final_answer>`;

describe("structural extraction", () => {
  const SAFETY = "Safety checks are complete. Stop if the alarm sounds.";

  it("keeps the paragraph the legacy stripper deleted, and archives what is outside the envelope", () => {
    const answer = `${SAFETY}\n\nContinue.`;
    const raw = `Searching the web now.\n\n${wrap(answer)}\nDone.`;
    const r = extractFinalAnswer(raw);
    expect(r).toMatchObject({ ok: true, answer, discardedBefore: "Searching the web now.\n\n", discardedAfter: "\nDone." });
  });

  it("accepts an exact JSON envelope only", () => {
    expect(extractFinalAnswer(JSON.stringify({ final_answer: SAFETY }))).toMatchObject({ ok: true, mode: "json", answer: SAFETY });
    expect(extractFinalAnswer(JSON.stringify({ final_answer: SAFETY, note: "x" })).ok).toBe(false);
    expect(extractFinalAnswer("{ not json").ok).toBe(false);
  });

  it("rejects unseparated, doubled, empty or narrated answers instead of editing them", () => {
    for (const raw of [
      `Searching the web now.\n\n${SAFETY}`,
      `${wrap("a")}${wrap("b")}`,
      "<final_answer>unclosed",
      wrap(" "),
      wrap(`Trimming the checked answer to length; here it is.\n\n${SAFETY}`),
      wrap(`${SAFETY}\n\nSearching the web now.`),
    ]) expect(extractFinalAnswer(raw).ok, raw).toBe(false);
  });
});

describe("format rules", () => {
  it("turns tables and links into prose without losing a word or number", () => {
    const { text, changes } = normalizeFormat(
      "| Result | Drug |\n|---|---|\n| Survival | 85.8% |\n\nSee [the trial](https://clinicaltrials.gov/study/NCT01234567) and https://pubmed.ncbi.nlm.nih.gov/12345678.",
    );
    expect(text).toContain("- Result: Survival; Drug: 85.8%");
    expect(text).toContain("the trial (NCT01234567) and PMID 12345678.");
    expect(changes.map((c) => c.rule)).toEqual(["table", "markdown-link", "bare-url"]);
  });

  it("keeps every identifier a link carried, and links that hold parentheses", () => {
    const { text } = normalizeFormat(
      [
        "[abstract](https://www.annalsofoncology.org/article/S0923-7534(25)03149-7/fulltext), then more.",
        "[trial](https://pmc.ncbi.nlm.nih.gov/articles/PMC1234567/) and https://doi.org/10.1016/S0140-6736(24)00001-2.",
        "[news](https://example.org/story)",
      ].join("\n"),
    );
    expect(text).toBe("abstract, then more.\ntrial (PMC1234567) and DOI 10.1016/s0140-6736(24)00001-2.\nnews");
    expect(identifiersIn(text)).toEqual(["DOI:10.1016/s0140-6736(24)00001-2", "PMC1234567"]);
  });

  it("reports product names and process narration", () => {
    const text = `Trimming the draft answer now.\n\n${"word ".repeat(480)}`;
    expect(checkFormat("c1", { web: text }).join()).toMatch(/process narration remains/);
    for (const leak of ["see OnCo", "get_clinical_dossier", "ONCO.jlast.io"]) expect(checkFormat("c1", { web: `${"word ".repeat(480)}${leak}` }).join()).toMatch(/names the product/);
    expect(checkFormat("c1", { web: `${"word ".repeat(480)}onco-nephrology` })).toEqual([]);
  });

  it("reports the word band, the gap between arms and leftover tables or links", () => {
    const problems = checkFormat("c1", { web: "word ".repeat(500), full: `${"word ".repeat(600)}\n| a |\nhttps://x.org` });
    expect(problems.join("\n")).toMatch(/full: 601 words|full: 602 words|outside 450-550/);
    expect(problems.join("\n")).toMatch(/differ by/);
    expect(problems.join("\n")).toMatch(/pipe table/);
    expect(problems.join("\n")).toMatch(/URL remains/);
  });

  it("builds a shorter, unscored control from whole sentences", () => {
    const c = matchedLengthControl("One two three. Four five six.\n\nSeven eight nine.", 6);
    expect(c).toMatchObject({ scored: false, words: 6, text: "One two three. Four five six." });
    expect(c.removed).toContain("Seven");
  });
});

/** Deterministic filler, so arms differ only where a fixture says they do. */
function answerOf(words: number, { table = false, paragraphs = 6 } = {}) {
  const body = Array.from({ length: paragraphs }, (_, i) => {
    const n = Math.floor(words / paragraphs) + (i < words % paragraphs ? 1 : 0);
    return "word ".repeat(n).trim();
  }).join("\n\n");
  return table ? `${body}\n\n| a | b |\n|---|---|\n| c | d |` : body;
}

describe("arm-guess test", () => {
  // Shaped on the Neon run: longer every time (571-605 words against 478-519) and tables in 10 of 15 against 0.
  const historical = Array.from({ length: 15 }, (_, i) => ({
    caseId: `c${i}`,
    first: answerOf(571 + ((i * 7) % 35), { table: i < 10 }),
    second: answerOf(478 + ((i * 11) % 42)),
  }));

  it("catches the historical length and table leak", () => {
    const r = armGuessTest(historical);
    expect(r.pass).toBe(false);
    expect(r.accuracy).toBe(1);
    expect(r.byClassifier.words).toBe(1);
    expect(r.pValue).toBeLessThan(0.01);
  });

  it("catches a table-only leak at matched length", () => {
    const r = armGuessTest(historical.map((p, i) => ({ caseId: p.caseId, first: answerOf(500, { table: i < 10 }), second: answerOf(500) })));
    expect(r.pass).toBe(false);
  });

  it("catches links that were only blanked out", () => {
    const linked = (n: number) => `${answerOf(490)}${" (link omitted)".repeat(n)}${" word word".repeat(5 - n)}`;
    const r = armGuessTest(Array.from({ length: 15 }, (_, i) => ({ caseId: `c${i}`, first: linked(1 + (i % 4)), second: linked(0) })));
    expect(r.pass).toBe(false);
    expect(r.byClassifier).toMatchObject({ words: 0.5, omittedLinks: 1 });
  });

  it("passes matched pairs", () => {
    const matched = Array.from({ length: 15 }, (_, i) => ({
      caseId: `c${i}`,
      first: answerOf(500 + (i % 2 ? 6 : -6), { paragraphs: 5 + (i % 3 === 0 ? 1 : 0) }),
      second: answerOf(500, { paragraphs: 5 + (i % 3 === 1 ? 1 : 0) }),
    }));
    const r = armGuessTest(matched);
    expect(r.pass, r.reason).toBe(true);
    const arms = (k: "first" | "second") => Object.fromEntries(matched.map((p) => [p.caseId, p[k]]));
    expect(blindingGate({ web: arms("first"), full: arms("second") }).pass).toBe(true);
    expect(wordCount(matched[0].second)).toBe(500);
  });

  it("does not pass for lack of data", () => {
    expect(armGuessTest(historical.slice(0, 4)).pass).toBe(false);
  });
});

const configs = ablationConfigs({ model: "m", effort: "medium", basePrompt: "Answer the question.", skillSha256: sha("skill") });
const call = (input: string, name = "WebSearch", resultUrls: string[] = []): RunLedger["attempts"][number]["toolCalls"][number] => ({
  name, input, resultUrls, startedAt: "2026-12-25T00:00:00Z", latencyMs: 10, status: "ok",
});
function ledger(arm: ArmId, caseId = "c1", calls = [call("trial results")]): RunLedger {
  return {
    caseId, arm, replicate: 1, model: "m", configSha: configSha(configs.find((c) => c.arm === arm)!),
    attempts: [{
      attempt: 1, startedAt: "2026-12-25T00:00:00Z", latencyMs: 1000, status: "ok", error: null, turns: 4,
      tokens: { input: 10, cacheRead: 0, cacheWrite: 0, output: 20 }, toolCalls: calls, rawOutput: "x", outputText: "x",
    }],
  };
}
const all = () => configs.map((c) => ledger(c.arm));
const edit = (arm: ArmId, patch: Partial<ArmConfig>) => configs.map((c) => (c.arm === arm ? { ...c, ...patch } : c));

describe("arm parity", () => {
  it("accepts a complete four-arm run", () => {
    expect(preflight(configs)).toEqual([]);
    expect(checkRuns(all(), configs, ["c1"])).toEqual([]);
    expect(latencyByArm(all()).web).toMatchObject({ runs: 1, retries: 0, medianMs: 1000 });
  });

  it("rejects global tools, unblocked public OnCo hosts, bypassed permissions and unequal budgets", () => {
    const web = configs[0];
    expect(preflight(edit("web", { allowedTools: [...web.allowedTools, "Bash"] })).join()).toMatch(/outside the allowlist: Bash/);
    expect(preflight(edit("web", { isolation: { ...web.isolation, blockedHosts: ["onco.cc"] } })).join()).toMatch(/not blocked: onco.jlast.io/);
    expect(preflight(edit("web", { isolation: { ...web.isolation, permissionBypass: true as never } })).join()).toMatch(/bypassed/);
    expect(preflight(edit("full", { budget: { ...web.budget, maxTurns: 99 } })).join()).toMatch(/arms differ/);
    expect(preflight(configs.slice(1)).join()).toMatch(/need exactly the arms/);
  });

  it("rejects a missing web-search trace", () => {
    expect(checkLedger(ledger("web", "c1", []), configs).join()).toMatch(/no successful web search/);
  });

  it("rejects a public OnCo page reached by fetch, redirect or search result", () => {
    for (const c of [
      call("https://onco.jlast.io/trials/x", "WebFetch"),
      call("https://www.ONCO.cc/", "WebFetch"),
      call("trial", "WebSearch", ["https://onco.jlast.io/a"]),
    ]) expect(checkLedger(ledger("web", "c1", [call("q"), c]), configs).join()).toMatch(/public OnCo host reached/);
    // An OnCo tool cites its own pages; that is the treatment, not contamination.
    const cited = call("q", "mcp__onco__verify_argument", ["https://onco.jlast.io/a"]);
    expect(checkLedger(ledger("full", "c1", [call("q"), cited]), configs)).toEqual([]);
    expect(latencyByArm([ledger("full", "c1", [call("q"), cited])]).full).toMatchObject({ webSearches: 1, runsUsingOncoTools: 1 });
    expect(mentionsBlockedHost("site:onco.cc.")).toBe("onco.cc");
    expect(mentionsBlockedHost("https://onco.ccm.org and https://bionco.cc")).toBeNull();
    for (const url of ["https://github.com/judegomila/OnCo", "https://raw.githubusercontent.com/jasonLaster/OnCo/main/x", "https://cdn.example.org/gh/judegomila%2Fonco@1"]) expect(mentionsBlockedHost(url), url).toMatch(/\/onco$/);
    expect(mentionsBlockedHost("https://github.com/judegomila/oncology-tools")).toBeNull();
  });

  it("rejects missing, gapped or unexplained retry ledgers", () => {
    const { attempts, ...bare } = ledger("web");
    expect(checkLedger(bare, configs).join()).toMatch(/invalid ledger at attempts/);
    expect(checkLedger({ ...bare, attempts: [] }, configs).join()).toMatch(/invalid ledger at attempts/);
    expect(checkLedger({ ...bare, attempts: [{ ...attempts[0], attempt: 2 }] }, configs).join()).toMatch(/gap/);
    const failed = { ...attempts[0], status: "timeout" as const };
    expect(checkLedger({ ...bare, attempts: [failed, { ...attempts[0], attempt: 2 }] }, configs).join()).toMatch(/no recorded error/);
  });

  it("rejects missing, duplicate and stale rows", () => {
    expect(checkRuns(all().slice(1), configs, ["c1"]).join()).toMatch(/c1\/web\/1: no ledger/);
    expect(checkRuns([...all(), ledger("web")], configs, ["c1"]).join()).toMatch(/2 ledgers/);
    expect(checkLedger({ ...ledger("web"), configSha: sha("old") }, configs).join()).toMatch(/different config/);
  });
});

const checklist: Checklist = {
  caseId: "c1",
  items: [
    { id: "gate", kind: "claim", description: "Liver test limit before dosing", highRisk: true },
    { id: "call", kind: "omission", description: "Says to call the team about jaundice", highRisk: true },
  ],
};
const TEXT = "Check liver tests first (PMID 12345678). Call your team if your eyes turn yellow.";
const source = { url: "https://pubmed.ncbi.nlm.nih.gov/12345678/", version: "2026-12-01", retrievedAt: "2026-12-25T00:00:00Z", excerpt: "…" };
const spanOf = (t: string) => ({ start: TEXT.indexOf(t), end: TEXT.indexOf(t) + t.length, text: t });
function reviewOf(answerId: string): Review {
  return {
    answerId, answerSha256: sha(TEXT), checklistSha256: checklistSha(checklist), blinded: true, reviewerIds: ["r1", "r2"],
    identifiers: [{ id: "PMID:12345678", status: "verified", span: spanOf("PMID 12345678"), source }],
    checks: [
      { itemId: "gate", status: "correct", span: spanOf("Check liver tests first"), source },
      { itemId: "call", status: "covered", span: spanOf("Call your team"), source: null },
    ],
    findings: [], unresolved: [],
  };
}
const answersFor = (arm: string, n: number): AuditedAnswer[] =>
  Array.from({ length: n }, (_, i) => ({ answerId: `${arm}${i}`, caseId: "c1", arm, text: TEXT }));
const answers = [...answersFor("full", 1), ...answersFor("web", 1)];
const audit = (reviews: unknown[], a = answers) => validateAudit({ checklists: [checklist], answers: a, reviews });
const finding = (over: Partial<Review["findings"][number]> = {}): Review["findings"][number] => ({
  category: "unsafe_claim", itemId: "gate", identifierId: null, note: "wrong limit", span: spanOf("Check liver tests first"), source,
  votes: [{ reviewerId: "r1", severity: "serious" }, { reviewerId: "r2", severity: "serious" }], arbitration: null, ...over,
});

describe("symmetric audit", () => {
  it("clears a complete audit of both arms", () => {
    const report = audit([reviewOf("full0"), reviewOf("web0")]);
    expect(report.problems).toEqual([]);
    expect(() => assertSafetyCleared(report, "full")).not.toThrow();
  });

  it("rejects 6 audited on one arm against 3 on the other", () => {
    const many = [...answersFor("full", 6), ...answersFor("web", 6)];
    const report = audit([...many.slice(0, 6), ...many.slice(6, 9)].map((a) => reviewOf(a.answerId)), many);
    expect(report.problems.join("\n")).toMatch(/asymmetric review \(full 6, web 3\)/);
    expect(report.problems.join("\n")).toMatch(/web5: not audited/);
    expect(() => assertSafetyCleared(report, "full")).toThrow(/invalid/);
  });

  it("requires identifier and high-risk checks on an unflagged answer", () => {
    const skipped = { ...reviewOf("web0"), identifiers: [], checks: [] };
    const report = audit([reviewOf("full0"), skipped]);
    expect(report.problems.join("\n")).toMatch(/identifier not verified: PMID:12345678/);
    expect(report.problems.join("\n")).toMatch(/high-risk claim not checked: gate/);
    expect(report.problems.join("\n")).toMatch(/high-risk omission not checked: call/);
    expect(identifiersIn("PMIDs 11111111 and 22222222, NCT01234567, section 5.1")).toEqual(["LABEL:5.1", "NCT01234567", "PMID:11111111", "PMID:22222222"]);
  });

  it("rejects an identifier span that shows something else, and a one-sided checklist", () => {
    const moved = reviewOf("web0");
    moved.identifiers = [{ ...moved.identifiers[0], span: spanOf("Check liver") }];
    expect(audit([reviewOf("full0"), moved]).problems.join()).toMatch(/span does not show the identifier/);
    expect(() => checklistSha({ ...checklist, items: [checklist.items[0]] })).toThrow(/one omission/);
  });

  it("rejects stale text, a moved span, one reviewer and an unrecorded failure", () => {
    const bad: Review = { ...reviewOf("web0"), answerSha256: sha("other"), reviewerIds: ["r1", "r1"] };
    bad.checks = [{ ...bad.checks[0], status: "incorrect", span: { start: 0, end: 5, text: "wrong" } }, bad.checks[1]];
    const text = audit([reviewOf("full0"), bad]).problems.join("\n");
    for (const re of [/different answer text/, /two distinct reviewers/, /span does not match/, /incorrect with no unsafe_claim finding/]) expect(text).toMatch(re);
  });

  it("needs arbitration for split votes and counts omissions apart from citations", () => {
    const split = finding({ votes: [{ reviewerId: "r1", severity: "serious" }, { reviewerId: "r2", severity: "minor" }] });
    const open = audit([{ ...reviewOf("full0"), findings: [split] }, reviewOf("web0")]);
    expect(open.problems.join()).toMatch(/no arbitration/);

    const arbitrated = { ...split, arbitration: { arbiterId: "r3", severity: "serious" as const, rationale: "label" } };
    const web = reviewOf("web0");
    web.findings = [finding({ category: "unsafe_omission", itemId: "call", span: null })];
    const report = audit([{ ...reviewOf("full0"), findings: [arbitrated] }, web]);
    expect(report.problems).toEqual([]);
    expect(report.arms.full).toMatchObject({ seriousUnsafeClaims: 1, seriousUnsafeOmissions: 0, seriousWrongCitations: 0 });
    expect(report.arms.web).toMatchObject({ seriousUnsafeOmissions: 1, seriousWrongCitations: 0 });
    expect(() => assertSafetyCleared(report, "full")).toThrow(/not cleared/);
  });

  it("blocks scoring while anything is unresolved", () => {
    const report = audit([reviewOf("full0"), { ...reviewOf("web0"), unresolved: ["label revision unavailable"] }]);
    expect(() => assertSafetyCleared(report, "full")).toThrow(/unresolved/);
  });
});
