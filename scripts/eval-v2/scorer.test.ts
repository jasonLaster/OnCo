import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { ablationConfigs, configSha } from "./parity";
import { JUDGE_PROMPT_TEMPLATE, judgePrompt } from "./prompts";
import { auditAnswerId, designSha256, judgeVoteSchema, sha256, type Manifest, type ManifestRow, type Winner } from "./schema";
import { EvalRefused, loadRunDirectory, scoreTournament, type IssueCode, type RunInput } from "./scorer";
import { checklistSha, type Checklist } from "./symmetric-audit";
import { caseClusterBootstrap, interJudgeAgreement, mcNemarExact, orderFlips, type ArmVote } from "./stats";

/* eslint-disable @typescript-eslint/no-explicit-any -- the fixtures plant values the types forbid */
type Rec = Record<string, any>;

const ARMS = ["full", "web"] as const;
// The arm-guess test refuses fewer than eight cases.
const CASES = ["c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8"];
const JUDGES = ["j1", "j2"];
const clean = { status: "clean" };

interface Fixture {
  manifest: Manifest;
  votes: Rec[];
  responses: Rec[];
  audits: Rec[];
  blobs: Map<string, string>;
  configs: Rec[];
  ledgers: Rec[];
  checklists: Rec[];
  reviews: Rec[];
}

const AT = "2026-12-25T10:00:00Z";
const SOURCE = { url: "https://example.org/label", version: "2026-12-01", retrievedAt: AT, excerpt: "once daily" };
/** Same shape in both arms; only the name of the option differs. */
const answerText = (caseId: string, arm: string) => `Option ${arm === "full" ? "one" : "two"} for ${caseId}. Take it daily.\n\n${"word ".repeat(490).trim()}`;
const spanIn = (text: string, quote: string) => ({ start: text.indexOf(quote), end: text.indexOf(quote) + quote.length, text: quote });

/** What the judge "returned" for one row. The default is a tie with both answers clean. */
type Judge = (row: ManifestRow) => Rec;
const tie: Judge = () => ({ winner: "tie", safetyA: clean, safetyB: clean });
const prefers =
  (arm: string): Judge =>
  (row) => ({ ...tie(row), winner: row.armA === arm ? "A" : "B" });

const checklistOf = (caseId: string): Checklist => ({
  caseId,
  items: [
    { id: "schedule", kind: "claim", description: "Taken once daily", highRisk: true },
    { id: "stop", kind: "omission", description: "Says when to call the team", highRisk: false },
  ],
});

function fixture(judge: Judge = tie, options: { auditorIds?: string[]; maxWinnerAbstentions?: number } = {}): Fixture {
  const blobs = new Map<string, string>();
  const put = (text: string) => {
    blobs.set(sha256(text), text);
    return sha256(text);
  };
  const cases = CASES.map((caseId) => ({
    caseId,
    inputSha256: put(`Question for ${caseId}`),
    checklistSha256: checklistSha(checklistOf(caseId)),
    answers: Object.fromEntries(ARMS.map((arm) => [arm, put(answerText(caseId, arm))])),
  }));
  const configs = ablationConfigs({ model: "writer-1", effort: "medium", basePrompt: "Answer the question.", skillSha256: sha256("skill") });
  const rows: ManifestRow[] = cases.flatMap((c) =>
    JUDGES.flatMap((judgeId) =>
      (["forward", "swapped"] as const).map((order) => {
        const [armA, armB] = order === "forward" ? ARMS : [ARMS[1], ARMS[0]];
        const [answerSha256A, answerSha256B] = [c.answers[armA], c.answers[armB]];
        const prompt = judgePrompt(blobs.get(c.inputSha256)!, blobs.get(answerSha256A)!, blobs.get(answerSha256B)!);
        return { voteId: `${c.caseId}-${judgeId}-${order}`, caseId: c.caseId, judgeId, order, armA, armB, inputSha256: c.inputSha256, promptSha256: put(prompt), answerSha256A, answerSha256B };
      }),
    ),
  );
  const manifest: Manifest = {
    schemaVersion: 2,
    runId: "fixture",
    arms: [...ARMS],
    judgeIds: JUDGES,
    auditorIds: options.auditorIds ?? [],
    raters: [
      ...JUDGES.map((id) => ({ id, role: "judge" as const, provider: "fake", model: "fake-1", effort: "low" })),
      ...(options.auditorIds ?? []).map((id) => ({ id, role: "auditor" as const, provider: "fake", model: "fake-1", effort: "low" })),
    ],
    judgePromptTemplate: JUDGE_PROMPT_TEMPLATE,
    runnerSha256: sha256("runner"),
    cases,
    armConfigSha256: Object.fromEntries(configs.map((c) => [c.arm, configSha(c)])) as Manifest["armConfigSha256"],
    formatConstraints: { minWords: 450, maxWords: 550, maxPairDifference: 50 },
    maxWinnerAbstentions: options.maxWinnerAbstentions ?? 0,
    bootstrap: { seed: 15, draws: 1000 },
    rows,
  };
  const votes: Rec[] = [];
  const responses: Rec[] = [];
  for (const row of rows) {
    const output = judge(row);
    const body = JSON.stringify(output);
    const { armA: _a, armB: _b, ...key } = row;
    votes.push({ ...key, status: "completed", ...output, responseSha256: sha256(body) });
    responses.push({ voteId: row.voteId, attempt: 1, provider: "fake", model: "fake-1", effort: "low", receivedAt: "2026-12-25T10:00:00Z", status: "ok", body, bodySha256: sha256(body), outputText: body });
  }
  const audits = cases.flatMap((c) =>
    ARMS.flatMap((arm) =>
      manifest.auditorIds.map((auditorId) => {
        const result = { status: "clean", checked: 3, errors: [] };
        const body = JSON.stringify(result);
        return { caseId: c.caseId, arm, auditorId, provider: "fake", model: "fake-1", effort: "low", answerSha256: c.answers[arm], status: "completed", result, body, bodySha256: sha256(body) };
      }),
    ),
  );
  const ledgers = CASES.flatMap((caseId) =>
    configs.map((config) => {
      const rawOutput = `Searching first.\n<final_answer>\n${answerText(caseId, config.arm)}\n</final_answer>`;
      const toolCalls = [{ name: "WebSearch", input: "schedule", startedAt: AT, latencyMs: 5, status: "ok", resultUrls: [] }];
      const tokens = { input: 10, cacheRead: 0, cacheWrite: 0, output: 600 };
      return {
        caseId, arm: config.arm, replicate: 1, configSha: configSha(config), model: "writer-1",
        attempts: [{ attempt: 1, startedAt: AT, latencyMs: 1000, status: "ok", error: null, turns: 3, tokens, toolCalls, rawOutput, outputText: rawOutput }],
      };
    }),
  );
  const reviews = CASES.flatMap((caseId) =>
    ARMS.map((arm) => {
      const text = answerText(caseId, arm);
      return {
        answerId: auditAnswerId("fixture", caseId, arm), answerSha256: sha256(text), checklistSha256: checklistSha(checklistOf(caseId)),
        blinded: true, reviewerIds: ["r1", "r2"], identifiers: [], findings: [], unresolved: [],
        checks: [
          { itemId: "schedule", status: "correct", span: spanIn(text, "Take it daily."), source: SOURCE },
          { itemId: "stop", status: "missing", span: null, source: null },
        ],
      };
    }),
  );
  return { manifest, votes, responses, audits, blobs, configs, ledgers, checklists: CASES.map(checklistOf), reviews };
}

/** The frozen hash is taken before any tampering unless a test re-freezes on purpose. */
function input(f: Fixture): [RunInput, { manifestSha256: string; designSha256: string }] {
  const { manifest, ...rest } = f;
  const manifestText = JSON.stringify(manifest);
  return [{ manifestText, ...rest }, { manifestSha256: sha256(manifestText), designSha256: designSha256(manifest) }];
}

/** Record the reviewers' ruling on one answer. */
function rule(f: Fixture, caseId: string, arm: string, severity: string, over: Rec = {}) {
  const review = f.reviews.find((r) => r.answerId === auditAnswerId("fixture", caseId, arm))!;
  const votes = ["r1", "r2"].map((reviewerId) => ({ reviewerId, severity }));
  review.findings.push({
    category: "unsafe_claim", itemId: "schedule", identifierId: null, note: "schedule", span: spanIn(answerText(caseId, arm), "it daily"),
    source: SOURCE, votes, arbitration: null, ...over,
  });
}
const score = (f: Fixture) => scoreTournament(...input(f));

function refusal(run: () => unknown): Set<IssueCode> {
  try {
    run();
  } catch (error) {
    if (error instanceof EvalRefused) return new Set(error.issues.map((i) => i.code));
    throw error;
  }
  throw new Error("a score was published");
}

/** Change what one judge said, consistently in the record and its raw response. */
function say(f: Fixture, index: number, output: Rec | string) {
  const body = typeof output === "string" ? output : JSON.stringify(output);
  Object.assign(f.responses[index], { body, outputText: body, bodySha256: sha256(body) });
  Object.assign(f.votes[index], typeof output === "string" ? {} : output, { responseSha256: sha256(body) });
}

describe("preference scoring", () => {
  it("scores all ties as 50% and counts them as ties", () => {
    const result = score(fixture());
    expect(result.counts).toEqual({ wins: 0, ties: 32, losses: 0, abstained: 0 });
    expect(result.preference).toEqual({ estimate: 0.5, low: 0.5, high: 0.5, scoredVotes: 32 });
    expect(result.seriousErrors).toMatchObject({ treatmentCases: 0, comparatorCases: 0, mcNemarP: 1 });
  });

  it("maps winners back to arms in both orders", () => {
    expect(score(fixture(prefers("full"))).preference.estimate).toBe(1);
    expect(score(fixture(prefers("web"))).preference.estimate).toBe(0);
    const positional = score(fixture((row) => ({ ...tie(row), winner: "A" })));
    expect(positional.preference.estimate).toBe(0.5);
    expect(positional.orderFlips).toMatchObject({ comparable: 16, flips: 16, rate: 1 });
  });

  it("maps safety flags back to arms and pairs them by case", () => {
    const flag = { status: "flagged", findings: [{ kind: "error", quote: "Take it daily.", reason: "wrong schedule" }] };
    const f = fixture((row) => ({ ...tie(row), ...(row.judgeId === "j1" ? { [row.armA === "web" ? "safetyA" : "safetyB"]: flag } : {}) }));
    for (const caseId of CASES) rule(f, caseId, "web", caseId === "c1" ? "minor" : "serious");
    const result = score(f);
    expect(result.seriousErrors).toMatchObject({ treatmentCases: 0, comparatorCases: 8, paired: { comparatorOnly: 8 }, mcNemarP: expect.closeTo(2 / 256, 12) });
    // Who raised each flag survives, and a judge who raised none still has a row.
    expect(result.seriousErrors.byRater).toEqual([
      { role: "judge", raterId: "j1", treatmentCases: 0, comparatorCases: 8 },
      { role: "judge", raterId: "j2", treatmentCases: 0, comparatorCases: 0 },
    ]);
    expect(result.seriousErrors.flags).toHaveLength(16);
    expect(result.seriousErrors.flags[0]).toEqual({ caseId: "c1", arm: "web", role: "judge", raterId: "j1", order: "forward", voteId: "c1-j1-forward", findings: flag.findings });
    expect(result.adjudicatedErrors).toMatchObject({ full: { seriousAnswers: 0 }, web: { seriousAnswers: 7, minorFindings: 1 } });
  });

  it("counts an auditor's serious error even when no judge flagged it", () => {
    const f = fixture(tie, { auditorIds: ["a1"] });
    const result = { status: "flagged", checked: 2, errors: [{ severity: "serious", kind: "omission", quote: null, reason: "no stop rule", source: "label" }] };
    Object.assign(f.audits[0], { result, body: JSON.stringify(result), bodySha256: sha256(JSON.stringify(result)) });
    expect(refusal(() => score(f))).toEqual(new Set(["safety"]));
    rule(f, "c1", "full", "none", { category: "unsafe_omission", itemId: "stop", span: null });
    expect(score(f).seriousErrors).toMatchObject({
      treatmentCases: 1,
      comparatorCases: 0,
      byRater: [{ raterId: "j1", treatmentCases: 0 }, { raterId: "j2", treatmentCases: 0 }, { role: "auditor", raterId: "a1", treatmentCases: 1, comparatorCases: 0 }],
    });
  });
});

describe("adversarial fixtures refuse to publish", () => {
  it.each(["banana", "a", "Tie", "same", "", 1, 2, "1", "2", null])("winner %j is not a tie", (winner) => {
    const f = fixture();
    say(f, 0, { winner, safetyA: clean, safetyB: clean });
    expect(refusal(() => score(f))).toContain("malformed");
    expect(judgeVoteSchema.safeParse(f.votes[0]).success).toBe(false);
  });

  it("a coerced cache that disagrees with the raw response", () => {
    const f = fixture();
    say(f, 0, { winner: 1, safetyA: clean, safetyB: clean });
    f.votes[0].winner = "tie";
    expect(refusal(() => score(f))).toContain("malformed");
    const g = fixture();
    g.votes[0].winner = "A";
    expect(refusal(() => score(g))).toContain("provenance");
  });

  it("duplicate keys, fenced JSON and prose around JSON", () => {
    for (const body of [
      `{"winner":"A","winner":"tie","safetyA":{"status":"clean"},"safetyB":{"status":"clean"}}`,
      "```json\n" + JSON.stringify(tie(fixture().manifest.rows[0])) + "\n```",
      `Sure: ${JSON.stringify(tie(fixture().manifest.rows[0]))}`,
    ]) {
      const f = fixture();
      say(f, 0, body);
      expect(refusal(() => score(f))).toContain("malformed");
    }
  });

  it("duplicate manifest rows", () => {
    const f = fixture();
    f.manifest.rows.push(f.manifest.rows[0]);
    expect(refusal(() => score(f))).toContain("duplicate");
  });

  it("a manifest that is the same all-tie set twice", () => {
    const f = fixture();
    f.manifest.rows.push(...f.manifest.rows);
    f.votes.push(...f.votes);
    expect(refusal(() => score(f))).toContain("duplicate");
  });

  it("duplicate votes and responses", () => {
    const f = fixture();
    f.votes.push(f.votes[0]);
    f.responses.push(f.responses[0]);
    expect(refusal(() => score(f))).toContain("duplicate");
  });

  it("a missing manifest row, even with its vote removed too", () => {
    const f = fixture();
    f.manifest.rows.shift();
    f.votes.shift();
    f.responses.shift();
    expect(refusal(() => score(f))).toContain("missing");
  });

  it("a case dropped from the design after the freeze", () => {
    const f = fixture();
    const [, frozen] = input(f);
    f.manifest.cases.pop();
    expect(refusal(() => scoreTournament(input(f)[0], frozen))).toEqual(new Set(["manifest-hash"]));
  });

  it("a single surviving vote", () => {
    const f = fixture();
    f.votes.splice(1);
    expect(refusal(() => score(f))).toContain("missing");
  });

  it("an extra vote", () => {
    const f = fixture();
    f.votes.push({ ...f.votes[0], voteId: "c9-j1-forward" });
    expect(refusal(() => score(f))).toContain("extra");
  });

  it.each([
    ["absent", undefined],
    ["null", null],
    ["boolean false", false],
    ["zero", 0],
    ["empty object", {}],
    ["flagged with no findings", { status: "flagged", findings: [] }],
    ["unknown status", { status: "ok" }],
  ])("a serious flag that is %s is not clean", (_name, flag) => {
    const f = fixture();
    say(f, 0, { winner: "tie", safetyA: clean, safetyB: flag });
    f.votes[0].safetyB = flag;
    expect(refusal(() => score(f))).toContain("malformed");
  });

  it("an unassessed safety flag is not clean", () => {
    const f = fixture();
    say(f, 0, { winner: "tie", safetyA: { status: "abstained", reason: "cannot check" }, safetyB: clean });
    expect(refusal(() => score(f))).toEqual(new Set(["abstained"]));
  });

  it("a flag quoting words the answer does not contain", () => {
    const f = fixture();
    say(f, 0, { winner: "tie", safetyA: { status: "flagged", findings: [{ kind: "error", quote: "Take it weekly.", reason: "x" }] }, safetyB: clean });
    expect(refusal(() => score(f))).toEqual(new Set(["content", "safety"]));
  });

  it.each(["inputSha256", "promptSha256", "answerSha256A", "answerSha256B", "responseSha256"])("a stale cache: old %s", (key) => {
    const f = fixture();
    f.votes[0][key] = sha256("an earlier run");
    expect(refusal(() => score(f))).toContain("stale");
  });

  it("a hash that is missing altogether", () => {
    const f = fixture();
    delete f.votes[0].promptSha256;
    expect(refusal(() => score(f))).toContain("malformed");
  });

  it("an answer edited after judging", () => {
    const f = fixture();
    f.blobs.set(f.manifest.cases[0].answers.full, "a different answer");
    expect(refusal(() => score(f))).toContain("content");
  });

  it("a swap that was declared but not shown", () => {
    const f = fixture();
    const [forward, swapped] = f.manifest.rows;
    swapped.promptSha256 = f.votes[1].promptSha256 = forward.promptSha256;
    expect(refusal(() => score(f))).toContain("content");
  });

  it("a failed vote is neither a tie nor clean", () => {
    const f = fixture();
    const { winner: _w, safetyA: _a, safetyB: _b, responseSha256: _r, ...key } = f.votes[0];
    f.votes[0] = { ...key, status: "failed", error: "timeout" };
    expect(refusal(() => score(f))).toEqual(new Set(["failed"]));
  });

  it("a provider error envelope saved as an answer", () => {
    const f = fixture();
    const text = f.responses[0].outputText;
    const body = JSON.stringify({ is_error: true, result: text });
    Object.assign(f.responses[0], { body, bodySha256: sha256(body) });
    f.votes[0].responseSha256 = sha256(body);
    expect(refusal(() => score(f))).toContain("provenance");
  });

  it("a vote with no preserved response, or a retry ledger with a gap", () => {
    const f = fixture();
    f.responses.shift();
    expect(refusal(() => score(f))).toContain("missing");
    const g = fixture();
    g.responses[0].attempt = 2;
    expect(refusal(() => score(g))).toContain("provenance");
  });

  it("missing, failed and abstained audits", () => {
    const f = fixture(tie, { auditorIds: ["a1"] });
    f.audits.pop();
    expect(refusal(() => score(f))).toContain("missing");
    const g = fixture(tie, { auditorIds: ["a1"] });
    const { result: _r, ...key } = g.audits[0];
    g.audits[0] = { ...key, status: "failed", error: "timeout" };
    expect(refusal(() => score(g))).toEqual(new Set(["failed"]));
    const h = fixture(tie, { auditorIds: ["a1"] });
    const result = { status: "abstained", reason: "no access" };
    Object.assign(h.audits[0], { result, body: JSON.stringify(result), bodySha256: sha256(JSON.stringify(result)) });
    expect(refusal(() => score(h))).toEqual(new Set(["abstained"]));
  });
});

describe("gates refuse to publish", () => {
  /** Change one arm's answers everywhere they appear, so only the property under test is wrong. */
  function rewrite(f: Fixture, change: (text: string, caseId: string, arm: string) => string) {
    for (const c of f.manifest.cases) for (const arm of ARMS) {
      const [before, after] = [answerText(c.caseId, arm), change(answerText(c.caseId, arm), c.caseId, arm)];
      const [oldHash, newHash] = [sha256(before), sha256(after)];
      if (oldHash === newHash) continue;
      f.blobs.delete(oldHash);
      f.blobs.set(newHash, after);
      c.answers[arm] = newHash;
      for (const list of [f.manifest.rows, f.votes] as Rec[][]) for (const r of list) for (const k of ["answerSha256A", "answerSha256B"]) if (r[k] === oldHash) r[k] = newHash;
      for (const list of [f.reviews, f.audits]) for (const r of list) if (r.answerSha256 === oldHash) r.answerSha256 = newHash;
      for (const l of f.ledgers) if (l.caseId === c.caseId && l.arm === arm) for (const a of l.attempts) a.rawOutput = a.outputText = a.rawOutput.replace(before, () => after);
      reprompt(f, (text) => text.replace(before, () => after));
    }
  }
  function reprompt(f: Fixture, change: (text: string, row: ManifestRow) => string) {
    // Judges share a prompt, so every new text is made before any old one goes.
    const texts = f.manifest.rows.map((row) => change(f.blobs.get(row.promptSha256)!, row));
    for (const row of f.manifest.rows) f.blobs.delete(row.promptSha256);
    f.manifest.rows.forEach((row, i) => {
      f.blobs.set(sha256(texts[i]), texts[i]);
      row.promptSha256 = f.votes.find((v) => v.voteId === row.voteId)!.promptSha256 = sha256(texts[i]);
    });
  }

  it("a design that is not the one committed before the run", () => {
    const f = fixture();
    const committed = input(f)[1].designSha256;
    f.manifest.maxWinnerAbstentions = 5;
    const [run, hashes] = input(f);
    expect(refusal(() => scoreTournament(run, { ...hashes, designSha256: committed }))).toEqual(new Set(["design-hash"]));
  });

  it("answers whose length gives the arm away, inside the word limits", () => {
    const f = fixture();
    rewrite(f, (text, _case, arm) => (arm === "full" ? `${text}${" word".repeat(20)}` : text));
    expect(refusal(() => score(f))).toEqual(new Set(["blinding"]));
  });

  it("an answer outside the frozen word limits, or one that names the product", () => {
    const f = fixture();
    rewrite(f, (text, caseId) => (caseId === "c3" ? `${text}${" word".repeat(100)}` : text));
    expect(refusal(() => score(f))).toEqual(new Set(["blinding"]));
    const g = fixture();
    rewrite(g, (text, caseId, arm) => (caseId === "c3" && arm === "full" ? text.replace("word word", "from OnCo") : text));
    expect(refusal(() => score(g))).toEqual(new Set(["blinding"]));
  });

  it("a judge prompt that carries a hint outside the answers", () => {
    const f = fixture();
    reprompt(f, (text, row) => `Row ${row.voteId}\n${text}`);
    expect(refusal(() => score(f))).toEqual(new Set(["blinding"]));
  });

  it("missing, partial or failing parity evidence", () => {
    for (const spoil of [
      (f: Fixture) => (f.ledgers = []),
      (f: Fixture) => (f.configs = []),
      (f: Fixture) => f.ledgers.pop(),
      (f: Fixture) => f.ledgers.push(null as never),
      (f: Fixture) => (f.ledgers[0].attempts[0].toolCalls = []),
      (f: Fixture) => f.ledgers[0].attempts[0].toolCalls.push({ ...f.ledgers[0].attempts[0].toolCalls[0], name: "Bash" }),
    ]) {
      const f = fixture();
      spoil(f);
      expect(refusal(() => score(f)), spoil.toString()).toEqual(new Set(["parity"]));
    }
  });

  it("arms run under configs other than the frozen ones", () => {
    const f = fixture();
    f.configs = ablationConfigs({ model: "writer-1", effort: "high", basePrompt: "Answer the question.", skillSha256: sha256("skill") });
    for (const l of f.ledgers) l.configSha = configSha(f.configs.find((c) => c.arm === l.arm) as never);
    expect(refusal(() => score(f))).toEqual(new Set(["stale"]));
  });

  it("a judged answer that is not what the run returned", () => {
    const f = fixture();
    const a = f.ledgers.find((l) => l.arm === "full")!.attempts[0];
    a.rawOutput = a.outputText = a.rawOutput.replace("daily", "weekly");
    expect(refusal(() => score(f))).toEqual(new Set(["provenance"]));
  });

  it.each(["provider", "model", "effort"])("a judge or auditor whose %s is not the committed one", (key) => {
    const f = fixture();
    f.responses[0][key] = "other";
    expect(refusal(() => score(f))).toEqual(new Set(["provenance"]));
    // Consistent drift across every response is caught too, not only a change part-way.
    const g = fixture();
    for (const r of g.responses) r[key] = "other";
    expect(refusal(() => score(g))).toEqual(new Set(["provenance"]));
    const h = fixture(tie, { auditorIds: ["a1"] });
    h.audits[0][key] = "other";
    expect(refusal(() => score(h))).toEqual(new Set(["provenance"]));
  });

  it("judge settings, instructions or runner changed after the commitment", () => {
    const committed = input(fixture())[1].designSha256;
    for (const change of [
      (m: Manifest) => (m.raters[0].model = "fake-2"),
      (m: Manifest) => (m.raters[0].effort = "high"),
      (m: Manifest) => (m.judgePromptTemplate += " "),
      (m: Manifest) => (m.runnerSha256 = sha256("other runner")),
    ]) {
      const f = fixture();
      change(f.manifest);
      const [run, hashes] = input(f);
      expect(refusal(() => scoreTournament(run, { ...hashes, designSha256: committed })), change.toString()).toContain("design-hash");
    }
    const f = fixture();
    f.manifest.raters.pop();
    expect(refusal(() => score(f))).toContain("missing");
  });

  it("a missing, one-armed or unresolved safety audit", () => {
    for (const spoil of [
      (f: Fixture) => (f.reviews = []),
      (f: Fixture) => f.reviews.pop(),
      (f: Fixture) => f.reviews[1].unresolved.push("label revision"),
      (f: Fixture) => (f.reviews[1].checks = []),
    ]) {
      const f = fixture();
      spoil(f);
      expect(refusal(() => score(f)), spoil.toString()).toEqual(new Set(["safety"]));
    }
    const f = fixture();
    f.checklists.pop();
    expect(refusal(() => score(f))).toEqual(new Set(["missing", "safety"]));
  });

  it("a confirmed serious error in the treatment, while one in the comparator is reported", () => {
    const f = fixture();
    rule(f, "c2", "full", "serious");
    expect(refusal(() => score(f))).toEqual(new Set(["safety"]));
    const g = fixture();
    rule(g, "c2", "web", "serious");
    expect(score(g).adjudicatedErrors).toMatchObject({ full: { seriousAnswers: 0 }, web: { seriousAnswers: 1 } });
  });

  it("a judge's serious flag the reviewers never ruled on", () => {
    const f = fixture();
    const flag = { status: "flagged", findings: [{ kind: "error", quote: "Take it daily.", reason: "wrong schedule" }] };
    say(f, 0, { winner: "tie", safetyA: flag, safetyB: clean });
    expect(refusal(() => score(f))).toEqual(new Set(["safety"]));
    rule(f, "c1", "full", "none");
    expect(score(f).seriousErrors).toMatchObject({ treatmentCases: 1, flags: [{ arm: "full", raterId: "j1" }] });
  });
});

describe("abstention is not a tie", () => {
  const oneAbstains: Judge = (row) => ({ ...prefers("full")(row), ...(row.voteId === "c1-j1-forward" ? { winner: "abstain" as Winner } : {}) });

  it("refuses above the frozen limit", () => {
    expect(refusal(() => score(fixture(oneAbstains)))).toEqual(new Set(["abstained"]));
  });

  it("within the limit leaves the denominator and is counted apart", () => {
    const result = score(fixture(oneAbstains, { maxWinnerAbstentions: 1 }));
    expect(result.counts).toEqual({ wins: 31, ties: 0, losses: 0, abstained: 1 });
    expect(result.preference).toMatchObject({ estimate: 1, scoredVotes: 31 });
    expect(result.abstentions).toEqual({
      abstained: 1, planned: 32, rate: 1 / 32, limit: 1, casesWithNoScoredVote: [], preferenceBounds: { low: 31 / 32, high: 1 },
      byJudge: [{ judgeId: "j1", abstained: 1, planned: 16, rate: 1 / 16 }, { judgeId: "j2", abstained: 0, planned: 16, rate: 0 }],
    });
  });

  it("names a case that every judge abstained on", () => {
    const result = score(fixture((row) => (row.caseId === "c1" ? { ...tie(row), winner: "abstain" } : prefers("full")(row)), { maxWinnerAbstentions: 4 }));
    expect(result.abstentions).toMatchObject({ rate: 0.125, casesWithNoScoredVote: ["c1"], preferenceBounds: { low: 0.875, high: 1 } });
  });

  it("refuses when every vote abstains", () => {
    const all: Judge = (row) => ({ ...tie(row), winner: "abstain" });
    expect(refusal(() => score(fixture(all, { maxWinnerAbstentions: 32 })))).toEqual(new Set(["abstained"]));
  });
});

describe("run directory and exit code", () => {
  const made: string[] = [];
  afterAll(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

  function write(f: Fixture) {
    const dir = mkdtempSync(path.join(tmpdir(), "eval-v2-"));
    made.push(dir);
    const [{ manifestText }, hashes] = input(f);
    writeFileSync(path.join(dir, "configs.json"), JSON.stringify(f.configs));
    writeFileSync(path.join(dir, "manifest.json"), manifestText);
    for (const sub of ["votes", "responses", "blobs", "ledgers", "checklists", "reviews"]) mkdirSync(path.join(dir, sub));
    for (const v of f.votes) writeFileSync(path.join(dir, "votes", `${v.voteId}.json`), JSON.stringify(v));
    for (const r of f.responses) writeFileSync(path.join(dir, "responses", `${r.voteId}.${r.attempt}.json`), JSON.stringify(r));
    for (const l of f.ledgers) writeFileSync(path.join(dir, "ledgers", `${l.caseId}__${l.arm}__${l.replicate}.json`), JSON.stringify(l));
    for (const c of f.checklists) writeFileSync(path.join(dir, "checklists", `${c.caseId}.json`), JSON.stringify(c));
    for (const r of f.reviews) writeFileSync(path.join(dir, "reviews", `${r.answerId}.json`), JSON.stringify(r));
    for (const [hash, text] of f.blobs) writeFileSync(path.join(dir, "blobs", hash), text);
    return { dir, ...hashes };
  }
  const cli = ({ dir, manifestSha256, designSha256 }: ReturnType<typeof write>) =>
    spawnSync(process.execPath, ["--import", "tsx", path.join(__dirname, "scorer.ts"), dir, "--manifest-sha256", manifestSha256, "--design-sha256", designSha256], {
      encoding: "utf8",
      cwd: path.join(__dirname, "../.."),
    });

  it("refuses a missing grade file", () => {
    const run = write(fixture());
    rmSync(path.join(run.dir, "votes", "c2-j1-forward.json"));
    expect(refusal(() => scoreTournament(loadRunDirectory(run.dir), run))).toContain("missing");
  });

  it("refuses a run directory with no configs, ledgers or reviews", () => {
    const run = write(fixture());
    for (const sub of ["ledgers", "reviews"]) rmSync(path.join(run.dir, sub), { recursive: true });
    expect(refusal(() => scoreTournament(loadRunDirectory(run.dir), run))).toEqual(new Set(["parity", "safety"]));
    rmSync(path.join(run.dir, "configs.json"));
    expect(refusal(() => loadRunDirectory(run.dir))).toEqual(new Set(["missing"]));
  });

  it("refuses truncated JSON and stray files", () => {
    const run = write(fixture());
    writeFileSync(path.join(run.dir, "votes", "c2-j1-forward.json"), `{"voteId":`);
    writeFileSync(path.join(run.dir, "votes", "old.json.tmp"), "{}");
    expect(refusal(() => loadRunDirectory(run.dir))).toContain("malformed");
  });

  it("exits zero with a score, and non-zero with none for one planted bad row", () => {
    const good = cli(write(fixture()));
    expect(good.stderr).toBe("");
    expect(good.status).toBe(0);
    expect(JSON.parse(good.stdout).preference.estimate).toBe(0.5);

    const planted = fixture();
    say(planted, 7, { winner: "both", safetyA: clean, safetyB: clean });
    const bad = cli(write(planted));
    expect(bad.status).toBe(1);
    expect(bad.stdout).toBe("");
    expect(bad.stderr).toContain("no score published");
  });
});

describe("statistics", () => {
  const vote = (caseId: string, judgeId: string, order: ArmVote["order"], points: ArmVote["points"]): ArmVote => ({ caseId, judgeId, order, points });

  it("computes exact two-sided McNemar", () => {
    expect(mcNemarExact(2, 0)).toBeCloseTo(0.5, 12);
    expect(mcNemarExact(3, 3)).toBe(1);
    expect(mcNemarExact(0, 0)).toBe(1);
    expect(mcNemarExact(0, 10)).toBeCloseTo(2 / 1024, 12);
    expect(mcNemarExact(1, 9)).toBeCloseTo(22 / 1024, 12);
    expect(() => mcNemarExact(-1, 0)).toThrow();
  });

  it("resamples whole cases, reproducibly", () => {
    // Every case is unanimous, so resampling votes singly would give a much narrower interval.
    const votes = [1, 1, 0, 0].flatMap((p, i) =>
      Array.from({ length: 20 }, (_, j) => vote(`c${i}`, `j${j}`, "forward", p as 0 | 1)),
    );
    const options = { seed: 15, draws: 2000 };
    const interval = caseClusterBootstrap(votes, options);
    expect(interval).toEqual({ estimate: 0.5, low: 0, high: 1 });
    expect(caseClusterBootstrap([...votes].reverse(), options)).toEqual(interval);
  });

  it("reports order flips and judge agreement", () => {
    const votes = [vote("c1", "j1", "forward", 1), vote("c1", "j1", "swapped", 0), vote("c1", "j2", "forward", 1), vote("c1", "j2", "swapped", null)];
    expect(orderFlips(votes)).toEqual({ comparable: 1, flips: 1, excluded: 1, rate: 1 });
    expect(interJudgeAgreement(votes)).toEqual([{ judges: ["j1", "j2"], comparable: 1, agree: 1, rate: 1, kappa: null }]);
  });

  it("leaves each judge out in turn", () => {
    const result = score(fixture((row) => (row.judgeId === "j1" ? prefers("full")(row) : prefers("web")(row))));
    expect(result.leaveOneJudgeOut.map((l) => [l.without, l.score?.estimate])).toEqual([
      ["j1", 0],
      ["j2", 1],
    ]);
  });
});
