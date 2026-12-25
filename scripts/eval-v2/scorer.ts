/**
 * Fail-closed scorer for a paired, both-orders, multi-judge tournament.
 *
 * The denominator comes from the manifest's declared design (cases × arms × judges × orders), never from the files
 * that happen to exist. Any boundary failure throws `EvalRefused` and no score is produced. The caller pins the
 * manifest by SHA-256, so a case cannot be dropped from the design after the freeze.
 *
 * Three gates also have to pass, and none can be skipped: a missing input is a refusal.
 *   parity    every arm ran under its frozen config, with a complete ledger, and each judged answer is exactly what
 *             the arm's last attempt returned after structural extraction and format normalisation
 *   blinding  the judged answers meet the format limits and their shape does not give the arm away
 *   safety    both arms had the same full audit, nothing is unresolved, the treatment has no serious error, and every
 *             serious flag a judge or auditor raised was adjudicated in that audit
 *
 * Run directory: manifest.json, configs.json, ledgers/<caseId>__<arm>__<replicate>.json, checklists/<caseId>.json,
 * reviews/<answerId>.json, votes/<voteId>.json, responses/<voteId>.<attempt>.json,
 * audits/<caseId>__<arm>__<auditorId>.json, blobs/<sha256>.
 *
 *   tsx scripts/eval-v2/scorer.ts <run-dir> --design-sha256 <hex> --manifest-sha256 <hex>
 */
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import type { z } from "zod";
import { blindingGate, extractFinalAnswer, identityString, normalizeFormat } from "./blinding";
import { fillJudgePrompt } from "./prompts";
import { ARM_IDS, checkRuns, configSha, latencyByArm, type ArmConfig, type RunLedger } from "./parity";
import {
  answerBlock,
  auditAnswerId,
  auditOutputSchema,
  designSha256,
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
import { assertSafetyCleared, checklistSha, validateAudit, type AuditReport, type Checklist, type Review } from "./symmetric-audit";
import { caseClusterBootstrap, interJudgeAgreement, leaveOneJudgeOut, mcNemarExact, orderFlips, type ArmVote } from "./stats";

export type IssueCode =
  | "malformed"
  | "manifest-hash"
  | "design-hash"
  | "design"
  | "missing"
  | "extra"
  | "duplicate"
  | "stale"
  | "content"
  | "provenance"
  | "failed"
  | "abstained"
  | "parity"
  | "blinding"
  | "safety";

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
  /** The four frozen arm configs. */
  configs: unknown[];
  /** One run ledger per case × ablation arm. */
  ledgers: unknown[];
  /** One frozen claim and omission checklist per case. */
  checklists: unknown[];
  /** One symmetric-audit review per scored answer, keyed by `auditAnswerId`. */
  reviews: unknown[];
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
  const { arms, cases, judgeIds, auditorIds, raters, rows } = manifest;
  if (arms[0] === arms[1]) report("design", "the two arms have the same id");
  requireUnique(judgeIds, "judge", report);
  requireUnique(auditorIds, "auditor", report);
  matchKeys([...judgeIds.map((id) => `judge|${id}`), ...auditorIds.map((id) => `auditor|${id}`)], raters, (r) => `${r.role}|${r.id}`, "rater setting", report);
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
function envelopeProblem(ok: boolean, body: string, outputText: string | null): string | null {
  if (!ok) return outputText === null ? null : "a failed attempt has no output text";
  if (!outputText?.trim()) return "an ok attempt needs non-empty output text";
  let envelope: unknown;
  try {
    envelope = JSON.parse(body);
  } catch {
    return body === outputText ? null : "output text is not the body";
  }
  const fields = (envelope ?? {}) as Record<string, unknown>;
  if (fields.is_error || fields.error) return "the body is a provider error envelope";
  if (body === outputText) return null;
  return [fields.response, fields.result, fields.text].includes(outputText) ? null : "output text is not in the body";
}

function responseProblem(response: RawResponse): string | null {
  if (sha256(response.body) !== response.bodySha256) return "body does not match bodySha256";
  return envelopeProblem(response.status === "ok", response.body, response.outputText);
}

/** A gate that throws on malformed input has failed, not passed. */
function gate<T>(code: IssueCode, report: Report, run: () => T): T | null {
  try {
    return run();
  } catch (error) {
    report(code, (error as Error).message);
    return null;
  }
}

/** Arms ran as declared, and each judged answer is what its ledger says the arm returned. */
function checkParity(manifest: Manifest, input: RunInput, report: Report) {
  return gate("parity", report, () => {
    const configs = input.configs as ArmConfig[];
    const before = checkRuns(input.ledgers, configs, manifest.cases.map((c) => c.caseId));
    for (const problem of before) report("parity", problem);
    for (const arm of ARM_IDS) {
      const config = configs.find((c) => c.arm === arm);
      if (config && configSha(config) !== manifest.armConfigSha256[arm]) report("stale", `config for ${arm} is not the frozen one`);
    }
    if (before.length > 0) return null;

    const ledgers = input.ledgers as RunLedger[];
    for (const run of ledgers) {
      const at = `ledger ${run.caseId}/${run.arm}`;
      for (const a of run.attempts) {
        const problem = envelopeProblem(a.status === "ok", a.rawOutput, a.outputText);
        if (problem) report("provenance", `${at} attempt ${a.attempt}: ${problem}`);
      }
      if (!manifest.arms.includes(run.arm)) continue;
      const extracted = extractFinalAnswer(run.attempts.at(-1)!.outputText ?? "");
      if (!extracted.ok) report("provenance", `${at}: ${extracted.reason}`);
      else {
        const judged = gate("provenance", report, () => normalizeFormat(extracted.answer).text);
        const expected = manifest.cases.find((c) => c.caseId === run.caseId)?.answers[run.arm];
        if (judged !== null && sha256(judged) !== expected) report("provenance", `${at}: the judged answer is not what this run returned`);
      }
    }
    return latencyByArm(ledgers);
  });
}

/** Computed from the exact texts the judges saw, so it cannot be left out or run on something else. */
function checkBlinding(manifest: Manifest, blobs: RunInput["blobs"], report: Report) {
  return gate("blinding", report, () => {
    const answers = Object.fromEntries(
      manifest.arms.map((arm) => [arm, Object.fromEntries(manifest.cases.map((c) => [c.caseId, blobs.get(c.answers[arm]) ?? ""]))]),
    );
    const result = blindingGate(answers, manifest.formatConstraints);
    for (const problem of result.format) report("blinding", problem);
    for (const guess of result.guesses) if (!guess.pass) report("blinding", guess.reason);

    // Every judge reads the committed instructions and nothing else around the case: a row id or an arm hint leaks.
    const identity = identityString(manifest.judgePromptTemplate);
    if (identity) report("blinding", `the judge instructions name ${identity}`);
    for (const row of manifest.rows) {
      const [input, a, b] = [row.inputSha256, row.answerSha256A, row.answerSha256B].map((h) => blobs.get(h) ?? "");
      if (blobs.get(row.promptSha256) !== fillJudgePrompt(manifest.judgePromptTemplate, input, a, b)) report("blinding", `row ${row.voteId}: the judge prompt is not the committed instructions`);
    }
    return result;
  });
}

/** The audit's answers come from the manifest, so another text or a one-armed list cannot be cleared instead. */
function checkSafety(manifest: Manifest, input: RunInput, report: Report): AuditReport | null {
  return gate("safety", report, () => {
    const checklists = input.checklists as Checklist[];
    matchKeys(manifest.cases.map((c) => c.caseId), checklists, (c) => c.caseId, "checklist", report);
    for (const c of manifest.cases) {
      const checklist = checklists.find((x) => x.caseId === c.caseId);
      if (checklist && checklistSha(checklist) !== c.checklistSha256) report("stale", `checklist ${c.caseId} is not the frozen one`);
    }
    const answers = manifest.cases.flatMap((c) =>
      manifest.arms.map((arm) => ({ answerId: auditAnswerId(manifest.runId, c.caseId, arm), caseId: c.caseId, arm, text: input.blobs.get(c.answers[arm]) ?? "" })),
    );
    const audit = validateAudit({ checklists, answers, reviews: input.reviews });
    for (const problem of audit.problems) report("safety", problem);
    if (audit.valid) assertSafetyCleared(audit, manifest.arms[0]);
    return audit;
  });
}

type Finding = { kind: string; quote: string | null; reason: string };
/** One serious flag, with who raised it. `order` and `voteId` are null for an auditor. */
export interface SeriousFlag {
  caseId: string;
  arm: string;
  role: "judge" | "auditor";
  raterId: string;
  order: ManifestRow["order"] | null;
  voteId: string | null;
  findings: Finding[];
}

function collectFlags(manifest: Manifest, votes: Map<string, JudgeVote>, audits: ErrorAudit[]): SeriousFlag[] {
  const judged = manifest.rows.flatMap((row) => {
    const vote = votes.get(row.voteId);
    if (vote?.status !== "completed") return [];
    return ([[vote.safetyA, row.armA], [vote.safetyB, row.armB]] as const).flatMap(([flag, arm]) =>
      flag.status === "flagged"
        ? [{ caseId: row.caseId, arm, role: "judge" as const, raterId: row.judgeId, order: row.order, voteId: row.voteId, findings: flag.findings }]
        : [],
    );
  });
  const audited = audits.flatMap((a) =>
    a.status === "completed" && a.result.status === "flagged"
      ? [{
          caseId: a.caseId, arm: a.arm, role: "auditor" as const, raterId: a.auditorId, order: null, voteId: null,
          findings: a.result.errors.filter((e) => e.severity === "serious").map(({ kind, quote, reason }) => ({ kind, quote, reason })),
        }]
      : [],
  );
  return [...judged, ...audited];
}

/** A flag nobody ruled on is not clean. The two reviewers may vote it down, but they must have voted on it. */
function checkAdjudicated(manifest: Manifest, flags: SeriousFlag[], input: RunInput, report: Report) {
  const reviews = new Map((input.reviews as Review[]).map((r) => [r.answerId, r]));
  for (const flag of flags) {
    const text = input.blobs.get(manifest.cases.find((c) => c.caseId === flag.caseId)?.answers[flag.arm] ?? "") ?? "";
    const ruled = reviews.get(auditAnswerId(manifest.runId, flag.caseId, flag.arm))?.findings ?? [];
    for (const { quote, reason } of flag.findings) {
      const matched = ruled.some(({ category, span }) => {
        if (quote === null) return category === "unsafe_omission";
        if (!span) return false;
        for (let at = text.indexOf(quote); at !== -1; at = text.indexOf(quote, at + 1)) if (at < span.end && span.start < at + quote.length) return true;
        return false;
      });
      if (!matched) report("safety", `${flag.caseId}/${flag.arm}: serious flag from ${flag.role} ${flag.raterId} was never adjudicated: ${(quote ?? reason).slice(0, 80)}`);
    }
  }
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

type RaterSetting = Manifest["raters"][number];

/** The call must have used the provider, model and effort committed for that judge or auditor. */
function checkRater(manifest: Manifest, role: RaterSetting["role"], id: string, used: Pick<RaterSetting, "provider" | "model" | "effort">, where: string, report: Report) {
  const setting = manifest.raters.find((r) => r.role === role && r.id === id);
  for (const key of ["provider", "model", "effort"] as const) {
    if (setting && used[key] !== setting[key]) report("provenance", `${where}: ${role} ${id} ran with ${key} ${used[key]}, the committed one is ${setting[key]}`);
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

export function scoreTournament(input: RunInput, options: { manifestSha256: string; designSha256: string }) {
  const manifest = readManifest(input, options.manifestSha256);
  const issues: Issue[] = [];
  const report: Report = (code, detail) => issues.push({ code, detail });
  const design = designSha256(manifest);
  if (design !== options.designSha256) report("design-hash", `the design is ${design}, the hash committed before the run is ${options.designSha256}`);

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

  for (const r of responses) {
    const judge = rows.get(r.voteId)?.judgeId;
    if (judge) checkRater(manifest, "judge", judge, r, `response ${r.voteId}.${r.attempt}`, report);
  }

  const auditKeys = manifest.cases.flatMap((c) => manifest.arms.flatMap((arm) => manifest.auditorIds.map((id) => `${c.caseId}|${arm}|${id}`)));
  matchKeys(auditKeys, audits, (a) => `${a.caseId}|${a.arm}|${a.auditorId}`, "audit", report);
  for (const audit of audits) {
    checkRater(manifest, "auditor", audit.auditorId, audit, `audit ${audit.caseId}/${audit.arm}/${audit.auditorId}`, report);
    checkAudit(audit, manifest, input.blobs, report);
  }

  const winnerAbstentions = votes.filter((v) => v.status === "completed" && v.winner === "abstain").length;
  if (winnerAbstentions > manifest.maxWinnerAbstentions) {
    report("abstained", `${winnerAbstentions} winner abstention(s), the frozen limit is ${manifest.maxWinnerAbstentions}`);
  }

  const parity = checkParity(manifest, input, report);
  const blinding = checkBlinding(manifest, input.blobs, report);
  const safety = checkSafety(manifest, input, report);
  const flags = collectFlags(manifest, votesById, audits);
  if (safety?.valid) checkAdjudicated(manifest, flags, input, report);

  if (issues.length > 0 || !parity || !blinding || !safety) throw new EvalRefused(issues);
  return summarise(manifest, votesById, flags, { designSha256: design, parity, blinding, safety });
}

type Gates = {
  designSha256: string;
  parity: ReturnType<typeof latencyByArm>;
  blinding: ReturnType<typeof blindingGate>;
  safety: AuditReport;
};

function summarise(manifest: Manifest, votes: Map<string, JudgeVote>, flags: SeriousFlag[], gates: Gates) {
  const [treatment, comparator] = manifest.arms;
  const counts = { wins: 0, ties: 0, losses: 0, abstained: 0 };

  const armVotes: ArmVote[] = manifest.rows.map((row) => {
    const vote = votes.get(row.voteId)!;
    if (vote.status !== "completed") throw new Error(`unreachable: failed vote ${row.voteId}`);
    const winner = vote.winner === "A" ? row.armA : vote.winner === "B" ? row.armB : vote.winner;
    let points: ArmVote["points"];
    if (winner === "abstain") [counts.abstained, points] = [counts.abstained + 1, null];
    else if (winner === "tie") [counts.ties, points] = [counts.ties + 1, 0.5];
    else if (winner === treatment) [counts.wins, points] = [counts.wins + 1, 1];
    else [counts.losses, points] = [counts.losses + 1, 0];
    return { caseId: row.caseId, judgeId: row.judgeId, order: row.order, points };
  });

  if (armVotes.every((v) => v.points === null)) throw new EvalRefused([{ code: "abstained", detail: "every vote abstained" }]);

  /** `${caseId}|${arm}` for every arm-answer any judge or auditor called seriously wrong. */
  const flagged = new Set(flags.map((f) => `${f.caseId}|${f.arm}`));
  const paired = { both: 0, treatmentOnly: 0, comparatorOnly: 0, neither: 0 };
  for (const { caseId } of manifest.cases) {
    const t = flagged.has(`${caseId}|${treatment}`);
    const c = flagged.has(`${caseId}|${comparator}`);
    paired[t && c ? "both" : t ? "treatmentOnly" : c ? "comparatorOnly" : "neither"]++;
  }

  const abstentions = armVotes.filter((v) => v.points === null);
  const abstained = (votes: ArmVote[]) => {
    const count = votes.filter((v) => v.points === null).length;
    return { abstained: count, planned: votes.length, rate: count / votes.length };
  };
  const boundWith = (points: 0 | 1) => armVotes.reduce((sum, v) => sum + (v.points ?? points), 0) / armVotes.length;
  const casesFlagged = (role: SeriousFlag["role"], raterId: string, arm: string) =>
    new Set(flags.filter((f) => f.role === role && f.raterId === raterId && f.arm === arm).map((f) => f.caseId)).size;
  const raters = [
    ...manifest.judgeIds.map((raterId) => ({ role: "judge" as const, raterId })),
    ...manifest.auditorIds.map((raterId) => ({ role: "auditor" as const, raterId })),
  ];

  return {
    runId: manifest.runId,
    designSha256: gates.designSha256,
    treatment,
    comparator,
    cases: manifest.cases.length,
    votes: armVotes.length,
    counts,
    /** Over the votes that expressed a view. Read it with `abstentions`, which holds what was left out. */
    preference: { ...caseClusterBootstrap(armVotes, manifest.bootstrap), scoredVotes: armVotes.length - abstentions.length },
    abstentions: {
      ...abstained(armVotes),
      limit: manifest.maxWinnerAbstentions,
      byJudge: manifest.judgeIds.map((judgeId) => ({ judgeId, ...abstained(armVotes.filter((v) => v.judgeId === judgeId)) })),
      /** Cases that have dropped out of the preference score altogether. */
      casesWithNoScoredVote: manifest.cases.map((c) => c.caseId).filter((id) => armVotes.every((v) => v.caseId !== id || v.points === null)),
      /** The score over all planned votes if every abstention had gone to the comparator, or to the treatment. */
      preferenceBounds: { low: boundWith(0), high: boundWith(1) },
    },
    gates: { blinding: gates.blinding.guesses, parity: gates.parity },
    /** Serious errors the two reviewers and arbiter confirmed, per arm. The treatment's count is zero or no score exists. */
    adjudicatedErrors: gates.safety.arms,
    /** Serious flags as raised, before adjudication. */
    seriousErrors: {
      /** Cases whose answer for that arm was flagged by any judge or auditor. */
      treatmentCases: paired.both + paired.treatmentOnly,
      comparatorCases: paired.both + paired.comparatorOnly,
      paired,
      mcNemarP: mcNemarExact(paired.treatmentOnly, paired.comparatorOnly),
      /** Every planned rater appears, with zeros, so silence is visible. */
      byRater: raters.map(({ role, raterId }) => ({
        role,
        raterId,
        treatmentCases: casesFlagged(role, raterId, treatment),
        comparatorCases: casesFlagged(role, raterId, comparator),
      })),
      flags,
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
    if (!["manifest.json", "configs.json", "ledgers", "checklists", "reviews", "votes", "responses", "audits", "blobs"].includes(name)) issues.push({ code: "extra", detail: name });
  }
  for (const name of ["manifest.json", "configs.json"]) {
    if (!existsSync(path.join(dir, name))) throw new EvalRefused([{ code: "missing", detail: name }]);
  }
  let configs: unknown;
  try {
    configs = parseStrictJson(readFileSync(path.join(dir, "configs.json"), "utf8"));
  } catch (error) {
    issues.push({ code: "malformed", detail: `configs.json: ${(error as Error).message.slice(0, 200)}` });
  }
  if (configs !== undefined && !Array.isArray(configs)) issues.push({ code: "malformed", detail: "configs.json is not a list" });

  const input: RunInput = {
    manifestText: readFileSync(path.join(dir, "manifest.json"), "utf8"),
    votes: records("votes", (r) => `${r.voteId}`),
    responses: records("responses", (r) => `${r.voteId}.${r.attempt}`),
    audits: records("audits", (r) => `${r.caseId}__${r.arm}__${r.auditorId}`),
    configs: Array.isArray(configs) ? configs : [],
    ledgers: records("ledgers", (r) => `${r.caseId}__${r.arm}__${r.replicate}`),
    checklists: records("checklists", (r) => `${r.caseId}`),
    reviews: records("reviews", (r) => `${r.answerId}`),
    blobs: new Map(list("blobs").map((name) => [name, readFileSync(path.join(dir, "blobs", name), "utf8")])),
  };
  if (issues.length > 0) throw new EvalRefused(issues);
  return input;
}

function main(argv: string[]) {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { "design-sha256": { type: "string" }, "manifest-sha256": { type: "string" } } });
  const manifestSha256 = values["manifest-sha256"];
  const design = values["design-sha256"];
  if (positionals.length !== 1 || !manifestSha256 || !design) throw new Error("usage: scorer.ts <run-dir> --design-sha256 <hex> --manifest-sha256 <hex>");
  process.stdout.write(`${JSON.stringify(scoreTournament(loadRunDirectory(positionals[0]), { manifestSha256, designSha256: design }), null, 2)}\n`);
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    process.exitCode = 1;
  }
}
