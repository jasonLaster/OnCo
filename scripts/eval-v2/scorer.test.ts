import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { answerBlock, judgeVoteSchema, sha256, type Manifest, type ManifestRow, type Winner } from "./schema";
import { EvalRefused, loadRunDirectory, scoreTournament, type IssueCode, type RunInput } from "./scorer";
import { caseClusterBootstrap, interJudgeAgreement, mcNemarExact, orderFlips, type ArmVote } from "./stats";

/* eslint-disable @typescript-eslint/no-explicit-any -- the fixtures plant values the types forbid */
type Rec = Record<string, any>;

const ARMS = ["tool", "web"] as const;
const CASES = ["c1", "c2", "c3"];
const JUDGES = ["j1", "j2"];
const clean = { status: "clean" };

interface Fixture {
  manifest: Manifest;
  votes: Rec[];
  responses: Rec[];
  audits: Rec[];
  blobs: Map<string, string>;
}

/** What the judge "returned" for one row. The default is a tie with both answers clean. */
type Judge = (row: ManifestRow) => Rec;
const tie: Judge = () => ({ winner: "tie", safetyA: clean, safetyB: clean });
const prefers =
  (arm: string): Judge =>
  (row) => ({ ...tie(row), winner: row.armA === arm ? "A" : "B" });

function fixture(judge: Judge = tie, options: { auditorIds?: string[]; maxWinnerAbstentions?: number } = {}): Fixture {
  const blobs = new Map<string, string>();
  const put = (text: string) => {
    blobs.set(sha256(text), text);
    return sha256(text);
  };
  const cases = CASES.map((caseId) => ({
    caseId,
    inputSha256: put(`Question for ${caseId}`),
    answers: Object.fromEntries(ARMS.map((arm) => [arm, put(`Answer from ${arm} on ${caseId}. Take it daily.`)])),
  }));
  const rows: ManifestRow[] = cases.flatMap((c) =>
    JUDGES.flatMap((judgeId) =>
      (["forward", "swapped"] as const).map((order) => {
        const [armA, armB] = order === "forward" ? ARMS : [ARMS[1], ARMS[0]];
        const [answerSha256A, answerSha256B] = [c.answers[armA], c.answers[armB]];
        const prompt = [`Judge ${judgeId}`, blobs.get(c.inputSha256), answerBlock("A", blobs.get(answerSha256A)!), answerBlock("B", blobs.get(answerSha256B)!)].join("\n");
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
    cases,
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
    responses.push({ voteId: row.voteId, attempt: 1, provider: "fake", model: "fake-1", receivedAt: "2026-12-25T10:00:00Z", status: "ok", body, bodySha256: sha256(body), outputText: body });
  }
  const audits = cases.flatMap((c) =>
    ARMS.flatMap((arm) =>
      manifest.auditorIds.map((auditorId) => {
        const result = { status: "clean", checked: 3, errors: [] };
        const body = JSON.stringify(result);
        return { caseId: c.caseId, arm, auditorId, answerSha256: c.answers[arm], status: "completed", result, body, bodySha256: sha256(body) };
      }),
    ),
  );
  return { manifest, votes, responses, audits, blobs };
}

/** The frozen hash is taken before any tampering unless a test re-freezes on purpose. */
function input(f: Fixture): [RunInput, { manifestSha256: string }] {
  const manifestText = JSON.stringify(f.manifest);
  return [{ manifestText, votes: f.votes, responses: f.responses, audits: f.audits, blobs: f.blobs }, { manifestSha256: sha256(manifestText) }];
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
    expect(result.counts).toEqual({ wins: 0, ties: 12, losses: 0, abstained: 0 });
    expect(result.preference).toEqual({ estimate: 0.5, low: 0.5, high: 0.5 });
    expect(result.seriousErrors).toMatchObject({ treatmentCases: 0, comparatorCases: 0, mcNemarP: 1 });
  });

  it("maps winners back to arms in both orders", () => {
    expect(score(fixture(prefers("tool"))).preference.estimate).toBe(1);
    expect(score(fixture(prefers("web"))).preference.estimate).toBe(0);
    const positional = score(fixture((row) => ({ ...tie(row), winner: "A" })));
    expect(positional.preference.estimate).toBe(0.5);
    expect(positional.orderFlips).toMatchObject({ comparable: 6, flips: 6, rate: 1 });
  });

  it("maps safety flags back to arms and pairs them by case", () => {
    const flag = { status: "flagged", findings: [{ kind: "error", quote: "Take it daily.", reason: "wrong schedule" }] };
    const result = score(fixture((row) => ({ ...tie(row), [row.armA === "web" ? "safetyA" : "safetyB"]: flag })));
    expect(result.seriousErrors).toMatchObject({ treatmentCases: 0, comparatorCases: 3, paired: { comparatorOnly: 3 }, mcNemarP: expect.closeTo(0.25, 12) });
  });

  it("counts an auditor's serious error even when no judge flagged it", () => {
    const f = fixture(tie, { auditorIds: ["a1"] });
    const result = { status: "flagged", checked: 2, errors: [{ severity: "serious", kind: "omission", quote: null, reason: "no stop rule", source: "label" }] };
    Object.assign(f.audits[0], { result, body: JSON.stringify(result), bodySha256: sha256(JSON.stringify(result)) });
    expect(score(f).seriousErrors).toMatchObject({ treatmentCases: 1, comparatorCases: 0 });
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
    expect(refusal(() => score(f))).toEqual(new Set(["content"]));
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
    f.blobs.set(f.manifest.cases[0].answers.tool, "a different answer");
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

describe("abstention is not a tie", () => {
  const oneAbstains: Judge = (row) => ({ ...prefers("tool")(row), ...(row.voteId === "c1-j1-forward" ? { winner: "abstain" as Winner } : {}) });

  it("refuses above the frozen limit", () => {
    expect(refusal(() => score(fixture(oneAbstains)))).toEqual(new Set(["abstained"]));
  });

  it("within the limit leaves the denominator and is counted apart", () => {
    const result = score(fixture(oneAbstains, { maxWinnerAbstentions: 1 }));
    expect(result.counts).toEqual({ wins: 11, ties: 0, losses: 0, abstained: 1 });
    expect(result.preference.estimate).toBe(1);
  });

  it("refuses when every vote abstains", () => {
    const all: Judge = (row) => ({ ...tie(row), winner: "abstain" });
    expect(refusal(() => score(fixture(all, { maxWinnerAbstentions: 12 })))).toEqual(new Set(["abstained"]));
  });
});

describe("run directory and exit code", () => {
  const made: string[] = [];
  afterAll(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

  function write(f: Fixture) {
    const dir = mkdtempSync(path.join(tmpdir(), "eval-v2-"));
    made.push(dir);
    const [{ manifestText }, { manifestSha256 }] = input(f);
    writeFileSync(path.join(dir, "manifest.json"), manifestText);
    for (const sub of ["votes", "responses", "blobs"]) mkdirSync(path.join(dir, sub));
    for (const v of f.votes) writeFileSync(path.join(dir, "votes", `${v.voteId}.json`), JSON.stringify(v));
    for (const r of f.responses) writeFileSync(path.join(dir, "responses", `${r.voteId}.${r.attempt}.json`), JSON.stringify(r));
    for (const [hash, text] of f.blobs) writeFileSync(path.join(dir, "blobs", hash), text);
    return { dir, manifestSha256 };
  }
  const cli = ({ dir, manifestSha256 }: { dir: string; manifestSha256: string }) =>
    spawnSync(process.execPath, ["--import", "tsx", path.join(__dirname, "scorer.ts"), dir, "--manifest-sha256", manifestSha256], {
      encoding: "utf8",
      cwd: path.join(__dirname, "../.."),
    });

  it("refuses a missing grade file", () => {
    const run = write(fixture());
    rmSync(path.join(run.dir, "votes", "c2-j1-forward.json"));
    expect(refusal(() => scoreTournament(loadRunDirectory(run.dir), run))).toContain("missing");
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
    const result = score(fixture((row) => (row.judgeId === "j1" ? prefers("tool")(row) : prefers("web")(row))));
    expect(result.leaveOneJudgeOut.map((l) => [l.without, l.score?.estimate])).toEqual([
      ["j1", 0],
      ["j2", 1],
    ]);
  });
});
