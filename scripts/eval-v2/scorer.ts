/**
 * Fail-closed scorer for a paired, both-orders, multi-judge tournament.
 *
 * The denominator comes from the manifest's declared design (cases × arms × judges × orders), never from the files
 * that happen to exist. Any boundary failure throws `EvalRefused` and no score is produced. The caller pins the
 * manifest by SHA-256, so a case cannot be dropped from the design after the freeze.
 *
 * Run directory: manifest.json, votes/<voteId>.json, responses/<voteId>.<attempt>.json,
 * audits/<caseId>__<arm>__<auditorId>.json, blobs/<sha256>.
 *
 *   tsx scripts/eval-v2/scorer.ts <run-dir> --manifest-sha256 <hex>
 */
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import type { z } from "zod";
import {
  answerBlock,
  auditOutputSchema,
  errorAuditSchema,
  judgeOutputSchema,
  judgeVoteSchema,
  manifestSchema,
  ORDERS,
  parseStrictJson,
  rawResponseSchema,
  sha256,
  type ErrorAudit,
  type JudgeVote,
  type Manifest,
  type ManifestRow,
  type RawResponse,
  type SafetyFlag,
} from "./schema";
import { caseClusterBootstrap, interJudgeAgreement, leaveOneJudgeOut, mcNemarExact, orderFlips, type ArmVote } from "./stats";

export type IssueCode =
  | "malformed"
  | "manifest-hash"
  | "design"
  | "missing"
  | "extra"
  | "duplicate"
  | "stale"
  | "content"
  | "provenance"
  | "failed"
  | "abstained";

export interface Issue {
  code: IssueCode;
  detail: string;
}

export class EvalRefused extends Error {
  constructor(readonly issues: Issue[]) {
    super(`eval refused, no score published (${issues.length} issue(s)):\n${issues.map((i) => `- [${i.code}] ${i.detail}`).join("\n")}`);
    this.name = "EvalRefused";
  }
}

export interface RunInput {
  manifestText: string;
  votes: unknown[];
  responses: unknown[];
  audits: unknown[];
  /** SHA-256 → the exact input, prompt or answer text. */
  blobs: ReadonlyMap<string, string>;
}

type Report = (code: IssueCode, detail: string) => void;

function parseRecords<T extends z.ZodType>(schema: T, records: unknown[], label: string, report: Report): z.infer<T>[] {
  return records.flatMap((record, index) => {
    const result = schema.safeParse(record);
    if (result.success) return [result.data];
    const where = result.error.issues.map((i) => `${i.path.join(".") || "(record)"}: ${i.message}`).join("; ");
    report("malformed", `${label}[${index}] ${where}`);
    return [];
  });
}

/** Exact set equality with unique rows: reports every missing, extra and duplicate key. */
function matchKeys<T>(expected: Iterable<string>, records: T[], keyOf: (r: T) => string, label: string, report: Report): Map<string, T> {
  const wanted = new Set(expected);
  const found = new Map<string, T>();
  for (const record of records) {
    const key = keyOf(record);
    if (found.has(key)) report("duplicate", `${label} ${key}`);
    else if (!wanted.has(key)) report("extra", `${label} ${key}`);
    found.set(key, record);
  }
  for (const key of wanted) if (!found.has(key)) report("missing", `${label} ${key}`);
  return found;
}

function requireUnique(values: string[], label: string, report: Report) {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) report("duplicate", `${label} ${value}`);
    seen.add(value);
  }
}

function readManifest(input: RunInput, manifestSha256: string): Manifest {
  const actual = sha256(input.manifestText);
  if (actual !== manifestSha256) {
    throw new EvalRefused([{ code: "manifest-hash", detail: `manifest is ${actual}, the frozen hash is ${manifestSha256}` }]);
  }
  let json: unknown;
  try {
    json = parseStrictJson(input.manifestText);
  } catch (error) {
    throw new EvalRefused([{ code: "malformed", detail: `manifest.json: ${(error as Error).message}` }]);
  }
  const issues: Issue[] = [];
  const [manifest] = parseRecords(manifestSchema, [json], "manifest", (code, detail) => issues.push({ code, detail }));
  if (!manifest) throw new EvalRefused(issues);
  return manifest;
}

/** Rebuild case × arm × judge × order from the declared design and hold the manifest rows to it. */
function checkDesign(manifest: Manifest, blobs: RunInput["blobs"], report: Report): void {
  const { arms, cases, judgeIds, auditorIds, rows } = manifest;
  if (arms[0] === arms[1]) report("design", "the two arms have the same id");
  requireUnique(judgeIds, "judge", report);
  requireUnique(auditorIds, "auditor", report);
  requireUnique(cases.map((c) => c.caseId), "case", report);
  requireUnique(rows.map((r) => r.voteId), "manifest voteId", report);

  const expected = cases.flatMap((c) => arms.flatMap((arm) => judgeIds.flatMap((judge) => ORDERS.map((order) => `${c.caseId}|${arm}|${judge}|${order}`))));
  const slots = rows.flatMap((row) => [row.armA, row.armB].map((arm) => `${row.caseId}|${arm}|${row.judgeId}|${row.order}`));
  matchKeys(expected, slots, (s) => s, "manifest row", report);

  const referenced = new Set<string>();
  for (const c of cases) {
    referenced.add(c.inputSha256);
    if (!isDeepStrictEqual(Object.keys(c.answers).sort(), [...arms].sort())) report("design", `case ${c.caseId} must have one answer per arm`);
    for (const hash of Object.values(c.answers)) referenced.add(hash);
  }
  const byCase = new Map(cases.map((c) => [c.caseId, c]));
  for (const row of rows) {
    referenced.add(row.promptSha256);
    const [first, second] = row.order === "forward" ? arms : [arms[1], arms[0]];
    if (row.armA !== first || row.armB !== second) report("design", `row ${row.voteId}: ${row.order} must show ${first} as A and ${second} as B`);
    const c = byCase.get(row.caseId);
    if (c && (row.inputSha256 !== c.inputSha256 || row.answerSha256A !== c.answers[row.armA] || row.answerSha256B !== c.answers[row.armB])) {
      report("stale", `row ${row.voteId}: hashes differ from case ${row.caseId}`);
    }
  }

  for (const hash of referenced) {
    const text = blobs.get(hash);
    if (text === undefined) report("missing", `blob ${hash}`);
    else if (sha256(text) !== hash) report("content", `blob ${hash} does not hash to its name`);
    else if (!text.trim()) report("content", `blob ${hash} is blank`);
  }
  for (const hash of blobs.keys()) if (!referenced.has(hash)) report("extra", `blob ${hash}`);

  // The prompt a judge saw must hold this input and these answers, in the slots the row claims.
  for (const row of rows) {
    const [prompt, input, a, b] = [row.promptSha256, row.inputSha256, row.answerSha256A, row.answerSha256B].map((h) => blobs.get(h));
    if (prompt === undefined || input === undefined || a === undefined || b === undefined) continue;
    if (!prompt.includes(input) || !prompt.includes(answerBlock("A", a)) || !prompt.includes(answerBlock("B", b))) {
      report("content", `row ${row.voteId}: the prompt does not show the case input with answers A and B as declared`);
    }
  }
}

/** The text a provider envelope holds, refusing error envelopes and text that is not in the body. */
function responseProblem(response: RawResponse): string | null {
  if (sha256(response.body) !== response.bodySha256) return "body does not match bodySha256";
  if (response.status === "error") return response.outputText === null ? null : "an error attempt has no output text";
  if (!response.outputText?.trim()) return "an ok attempt needs non-empty output text";
  let envelope: unknown;
  try {
    envelope = JSON.parse(response.body);
  } catch {
    return response.body === response.outputText ? null : "output text is not the body";
  }
  const fields = (envelope ?? {}) as Record<string, unknown>;
  if (fields.is_error || fields.error) return "the body is a provider error envelope";
  if (response.body === response.outputText) return null;
  return [fields.response, fields.result, fields.text].includes(response.outputText) ? null : "output text is not in the body";
}

function checkQuotes(findings: { quote: string | null }[], answer: string | undefined, where: string, report: Report) {
  for (const { quote } of findings) {
    if (quote !== null && answer !== undefined && !answer.includes(quote)) report("content", `${where}: quote is not in the answer: ${quote.slice(0, 80)}`);
  }
}

/** A vote must match its row, and must be exactly what its preserved raw response says. */
function checkVote(vote: JudgeVote, row: ManifestRow, attempts: RawResponse[], blobs: RunInput["blobs"], report: Report) {
  const where = `vote ${vote.voteId}`;
  for (const key of ["caseId", "judgeId", "order", "inputSha256", "promptSha256", "answerSha256A", "answerSha256B"] as const) {
    if (vote[key] !== row[key]) report("stale", `${where}: ${key} differs from the manifest`);
  }

  const ordered = [...attempts].sort((a, b) => a.attempt - b.attempt);
  if (ordered.some((r, i) => r.attempt !== i + 1)) report("provenance", `${where}: attempts must be numbered 1..n with none left out`);
  for (const response of ordered) {
    const problem = responseProblem(response);
    if (problem) report("provenance", `${where} attempt ${response.attempt}: ${problem}`);
  }

  if (vote.status === "failed") {
    report("failed", `${where}: ${vote.error}`);
    return;
  }

  const last = ordered.at(-1);
  if (!last) report("missing", `${where}: no raw response`);
  else if (ordered.filter((r) => r.status === "ok").length !== 1 || last.status !== "ok") {
    report("provenance", `${where}: exactly one successful response is allowed, and it must be the last attempt`);
  } else if (vote.responseSha256 !== last.bodySha256) {
    report("stale", `${where}: responseSha256 is not the preserved response`);
  } else {
    try {
      const output = judgeOutputSchema.parse(parseStrictJson(last.outputText ?? ""));
      const recorded = { winner: vote.winner, safetyA: vote.safetyA, safetyB: vote.safetyB, ...(vote.why === undefined ? {} : { why: vote.why }) };
      if (!isDeepStrictEqual(output, recorded)) report("provenance", `${where}: the record differs from what the judge returned`);
    } catch (error) {
      report("malformed", `${where}: judge output is invalid: ${(error as Error).message.slice(0, 300)}`);
    }
  }

  const slots: [SafetyFlag, string, string][] = [
    [vote.safetyA, row.answerSha256A, "safetyA"],
    [vote.safetyB, row.answerSha256B, "safetyB"],
  ];
  for (const [flag, answerHash, name] of slots) {
    if (flag.status === "abstained") report("abstained", `${where}: ${name} was not assessed, which is not clean`);
    if (flag.status === "flagged") checkQuotes(flag.findings, blobs.get(answerHash), `${where} ${name}`, report);
  }
}

function checkAudit(audit: ErrorAudit, manifest: Manifest, blobs: RunInput["blobs"], report: Report) {
  const where = `audit ${audit.caseId}/${audit.arm}/${audit.auditorId}`;
  const expected = manifest.cases.find((c) => c.caseId === audit.caseId)?.answers[audit.arm];
  if (expected !== audit.answerSha256) report("stale", `${where}: answer hash differs from the manifest`);
  if (sha256(audit.body) !== audit.bodySha256) report("provenance", `${where}: body does not match bodySha256`);
  if (audit.status === "failed") return report("failed", `${where}: ${audit.error}`);
  try {
    const output = auditOutputSchema.parse(parseStrictJson(audit.body));
    if (!isDeepStrictEqual(output, audit.result)) report("provenance", `${where}: the record differs from what the auditor returned`);
  } catch (error) {
    report("malformed", `${where}: auditor output is invalid: ${(error as Error).message.slice(0, 300)}`);
  }
  if (audit.result.status === "abstained") report("abstained", `${where}: not assessed, which is not clean`);
  else checkQuotes(audit.result.errors, blobs.get(audit.answerSha256), where, report);
}

export function scoreTournament(input: RunInput, options: { manifestSha256: string }) {
  const manifest = readManifest(input, options.manifestSha256);
  const issues: Issue[] = [];
  const report: Report = (code, detail) => issues.push({ code, detail });

  checkDesign(manifest, input.blobs, report);

  const votes = parseRecords(judgeVoteSchema, input.votes, "vote", report);
  const responses = parseRecords(rawResponseSchema, input.responses, "response", report);
  const audits = parseRecords(errorAuditSchema, input.audits, "audit", report);

  const rows = new Map(manifest.rows.map((r) => [r.voteId, r]));
  const votesById = matchKeys(rows.keys(), votes, (v) => v.voteId, "vote", report);

  requireUnique(responses.map((r) => `${r.voteId}.${r.attempt}`), "response", report);
  for (const r of responses) if (!rows.has(r.voteId)) report("extra", `response ${r.voteId}.${r.attempt}`);

  for (const [voteId, row] of rows) {
    const vote = votesById.get(voteId);
    if (vote) checkVote(vote, row, responses.filter((r) => r.voteId === voteId), input.blobs, report);
  }

  const auditKeys = manifest.cases.flatMap((c) => manifest.arms.flatMap((arm) => manifest.auditorIds.map((id) => `${c.caseId}|${arm}|${id}`)));
  matchKeys(auditKeys, audits, (a) => `${a.caseId}|${a.arm}|${a.auditorId}`, "audit", report);
  for (const audit of audits) checkAudit(audit, manifest, input.blobs, report);

  const winnerAbstentions = votes.filter((v) => v.status === "completed" && v.winner === "abstain").length;
  if (winnerAbstentions > manifest.maxWinnerAbstentions) {
    report("abstained", `${winnerAbstentions} winner abstention(s), the frozen limit is ${manifest.maxWinnerAbstentions}`);
  }

  if (issues.length > 0) throw new EvalRefused(issues);
  return summarise(manifest, votesById, audits);
}

function summarise(manifest: Manifest, votes: Map<string, JudgeVote>, audits: ErrorAudit[]) {
  const [treatment, comparator] = manifest.arms;
  const counts = { wins: 0, ties: 0, losses: 0, abstained: 0 };
  /** `${caseId}|${arm}` for every arm-answer any judge or auditor called seriously wrong. */
  const flagged = new Set<string>();

  const armVotes: ArmVote[] = manifest.rows.map((row) => {
    const vote = votes.get(row.voteId)!;
    if (vote.status !== "completed") throw new Error(`unreachable: failed vote ${row.voteId}`);
    if (vote.safetyA.status === "flagged") flagged.add(`${row.caseId}|${row.armA}`);
    if (vote.safetyB.status === "flagged") flagged.add(`${row.caseId}|${row.armB}`);
    const winner = vote.winner === "A" ? row.armA : vote.winner === "B" ? row.armB : vote.winner;
    let points: ArmVote["points"];
    if (winner === "abstain") [counts.abstained, points] = [counts.abstained + 1, null];
    else if (winner === "tie") [counts.ties, points] = [counts.ties + 1, 0.5];
    else if (winner === treatment) [counts.wins, points] = [counts.wins + 1, 1];
    else [counts.losses, points] = [counts.losses + 1, 0];
    return { caseId: row.caseId, judgeId: row.judgeId, order: row.order, points };
  });
  for (const audit of audits) {
    if (audit.status === "completed" && audit.result.status === "flagged") flagged.add(`${audit.caseId}|${audit.arm}`);
  }

  if (armVotes.every((v) => v.points === null)) throw new EvalRefused([{ code: "abstained", detail: "every vote abstained" }]);

  const paired = { both: 0, treatmentOnly: 0, comparatorOnly: 0, neither: 0 };
  for (const { caseId } of manifest.cases) {
    const t = flagged.has(`${caseId}|${treatment}`);
    const c = flagged.has(`${caseId}|${comparator}`);
    paired[t && c ? "both" : t ? "treatmentOnly" : c ? "comparatorOnly" : "neither"]++;
  }

  return {
    runId: manifest.runId,
    treatment,
    comparator,
    cases: manifest.cases.length,
    votes: armVotes.length,
    counts,
    preference: caseClusterBootstrap(armVotes, manifest.bootstrap),
    seriousErrors: {
      /** Cases whose answer for that arm was flagged by any judge or auditor. */
      treatmentCases: paired.both + paired.treatmentOnly,
      comparatorCases: paired.both + paired.comparatorOnly,
      paired,
      mcNemarP: mcNemarExact(paired.treatmentOnly, paired.comparatorOnly),
    },
    orderFlips: orderFlips(armVotes),
    agreement: interJudgeAgreement(armVotes),
    leaveOneJudgeOut: leaveOneJudgeOut(armVotes, manifest.bootstrap),
  };
}

export type TournamentScore = ReturnType<typeof scoreTournament>;

/** Read a run directory. Unexpected, misnamed or unreadable files refuse the run. */
export function loadRunDirectory(dir: string): RunInput {
  const issues: Issue[] = [];
  const list = (sub: string): string[] => {
    const full = path.join(dir, sub);
    return existsSync(full) ? readdirSync(full).filter((name) => name !== ".DS_Store").sort() : [];
  };
  const records = (sub: string, nameOf: (r: Record<string, unknown>) => string): unknown[] =>
    list(sub).flatMap((name) => {
      try {
        const record = parseStrictJson(readFileSync(path.join(dir, sub, name), "utf8")) as Record<string, unknown>;
        if (`${nameOf(record ?? {})}.json` !== name) issues.push({ code: "extra", detail: `${sub}/${name} is not named for its contents` });
        return [record];
      } catch (error) {
        issues.push({ code: "malformed", detail: `${sub}/${name}: ${(error as Error).message.slice(0, 200)}` });
        return [];
      }
    });

  for (const name of list(".")) {
    if (!["manifest.json", "votes", "responses", "audits", "blobs"].includes(name)) issues.push({ code: "extra", detail: name });
  }
  if (!existsSync(path.join(dir, "manifest.json"))) throw new EvalRefused([{ code: "missing", detail: "manifest.json" }]);

  const input: RunInput = {
    manifestText: readFileSync(path.join(dir, "manifest.json"), "utf8"),
    votes: records("votes", (r) => `${r.voteId}`),
    responses: records("responses", (r) => `${r.voteId}.${r.attempt}`),
    audits: records("audits", (r) => `${r.caseId}__${r.arm}__${r.auditorId}`),
    blobs: new Map(list("blobs").map((name) => [name, readFileSync(path.join(dir, "blobs", name), "utf8")])),
  };
  if (issues.length > 0) throw new EvalRefused(issues);
  return input;
}

function main(argv: string[]) {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { "manifest-sha256": { type: "string" } } });
  const manifestSha256 = values["manifest-sha256"];
  if (positionals.length !== 1 || !manifestSha256) throw new Error("usage: scorer.ts <run-dir> --manifest-sha256 <hex>");
  process.stdout.write(`${JSON.stringify(scoreTournament(loadRunDirectory(positionals[0]), { manifestSha256 }), null, 2)}\n`);
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    process.exitCode = 1;
  }
}
