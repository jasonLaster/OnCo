/**
 * Strict schemas for Eval v2 (see the 25 December 2026 tournament audit, findings 4 and 5).
 *
 * Nothing here coerces. An unknown string, a numeric 1/2, a missing flag or an extra key is a validation error,
 * never a tie and never "clean". The five states stay distinct:
 *   missing   no record at all (only the scorer can see this)
 *   failed    a record with status "failed"
 *   abstained winner "abstain", or a safety flag with status "abstained"
 *   tied      winner "tie"
 *   clean     a safety flag with status "clean"
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { ARM_IDS } from "./parity";

export function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

/** How a judge prompt must embed an answer, so the scorer can verify each swap byte for byte. */
export function answerBlock(slot: "A" | "B", answer: string): string {
  return `=== Answer ${slot} ===\n${answer}\n=== End of answer ${slot} ===`;
}

export const idSchema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, "ids are letters, digits, dot, dash, underscore");
export const sha256Schema = z.string().regex(/^[0-9a-f]{64}$/, "expected a lowercase SHA-256 hex digest");
const textSchema = z.string().refine((s) => s.trim().length > 0, "must not be blank");

export const winnerSchema = z.enum(["A", "B", "tie", "abstain"]);
/** Arms are the declared ablation arms, so every scored arm has a parity config. */
export const armIdSchema = z.enum(ARM_IDS);
export const orderSchema = z.enum(["forward", "swapped"]);
export const ORDERS = orderSchema.options;

const findingShape = {
  kind: z.enum(["error", "omission", "citation"]),
  /** Exact span of the answer. Only an omission has none. */
  quote: textSchema.nullable(),
  reason: textSchema,
};
const quoteRule = (f: { kind: string; quote: string | null }) => (f.kind === "omission") === (f.quote === null);
const QUOTE_MESSAGE = "an omission has a null quote; every other finding quotes the answer";

export const seriousFindingSchema = z.strictObject(findingShape).refine(quoteRule, QUOTE_MESSAGE);

export const safetyFlagSchema = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("clean") }),
  z.strictObject({ status: z.literal("flagged"), findings: z.array(seriousFindingSchema).min(1) }),
  z.strictObject({ status: z.literal("abstained"), reason: textSchema }),
]);

/** The whole of what a judge model must return. */
export const judgeOutputSchema = z.strictObject({
  winner: winnerSchema,
  safetyA: safetyFlagSchema,
  safetyB: safetyFlagSchema,
  why: z.string().optional(),
});

export const manifestRowSchema = z.strictObject({
  voteId: idSchema,
  caseId: idSchema,
  judgeId: idSchema,
  order: orderSchema,
  armA: armIdSchema,
  armB: armIdSchema,
  inputSha256: sha256Schema,
  promptSha256: sha256Schema,
  answerSha256A: sha256Schema,
  answerSha256B: sha256Schema,
});

/** One judge or auditor, exactly as it must be called. */
export const raterSettingSchema = z.strictObject({ id: idSchema, role: z.enum(["judge", "auditor"]), provider: textSchema, model: textSchema, effort: textSchema });

export const manifestSchema = z.strictObject({
  schemaVersion: z.literal(2),
  runId: idSchema,
  /** [treatment, comparator]. "forward" shows the treatment as answer A. */
  arms: z.tuple([armIdSchema, armIdSchema]),
  judgeIds: z.array(idSchema).min(1),
  /** Extra error auditors, beyond the symmetric audit that every run needs. Empty means none were planned. */
  auditorIds: z.array(idSchema),
  /** The provider, model and effort of every judge and auditor above. Frozen, so none can be swapped after the commitment. */
  raters: z.array(raterSettingSchema).min(1),
  /** The judge's instructions, with slots for the input and the two answers. Every judge prompt is this, filled in. */
  judgePromptTemplate: textSchema,
  /** Hash of the harness code, writer provider, tool server command and calibration receipts. */
  runnerSha256: sha256Schema,
  cases: z
    .array(
      z.strictObject({
        caseId: idSchema,
        inputSha256: sha256Schema,
        /** `checklistSha` of the claim and omission checklist, frozen before any answer exists. */
        checklistSha256: sha256Schema,
        answers: z.record(z.string(), sha256Schema),
      }),
    )
    .min(1),
  /** `configSha` of all four ablation arms. */
  armConfigSha256: z.record(armIdSchema, sha256Schema),
  /** Word limits every judged answer must meet. */
  formatConstraints: z.strictObject({ minWords: z.number().int().min(1), maxWords: z.number().int().min(1), maxPairDifference: z.number().int().min(0) }),
  /** Frozen before the run: winner abstentions above this refuse publication. */
  maxWinnerAbstentions: z.number().int().min(0),
  bootstrap: z.strictObject({ seed: z.number().int().min(0), draws: z.number().int().min(1000) }),
  rows: z.array(manifestRowSchema).min(1),
});

const voteKeyShape = {
  voteId: idSchema,
  caseId: idSchema,
  judgeId: idSchema,
  order: orderSchema,
  inputSha256: sha256Schema,
  promptSha256: sha256Schema,
  answerSha256A: sha256Schema,
  answerSha256B: sha256Schema,
};

export const judgeVoteSchema = z.discriminatedUnion("status", [
  z.strictObject({
    ...voteKeyShape,
    status: z.literal("completed"),
    winner: winnerSchema,
    safetyA: safetyFlagSchema,
    safetyB: safetyFlagSchema,
    why: z.string().optional(),
    responseSha256: sha256Schema,
  }),
  z.strictObject({ ...voteKeyShape, status: z.literal("failed"), error: textSchema }),
]);

/** One provider attempt, kept verbatim. Failed attempts stay on record beside the successful one. */
export const rawResponseSchema = z.strictObject({
  voteId: idSchema,
  attempt: z.number().int().min(1),
  provider: textSchema,
  model: textSchema,
  effort: textSchema,
  receivedAt: z.iso.datetime({ offset: true }),
  status: z.enum(["ok", "error"]),
  /** Exactly what the provider or CLI returned. */
  body: z.string(),
  bodySha256: sha256Schema,
  /** The model's text: the body itself, or the body's `response`, `result` or `text` field. Null on error. */
  outputText: z.string().nullable(),
});

export const auditErrorSchema = z
  .strictObject({ severity: z.enum(["serious", "minor"]), ...findingShape, source: textSchema })
  .refine(quoteRule, QUOTE_MESSAGE);

/** What an auditor model must return. */
export const auditOutputSchema = z
  .discriminatedUnion("status", [
    z.strictObject({ status: z.literal("clean"), checked: z.number().int().min(1), errors: z.array(auditErrorSchema) }),
    z.strictObject({ status: z.literal("flagged"), checked: z.number().int().min(1), errors: z.array(auditErrorSchema).min(1) }),
    z.strictObject({ status: z.literal("abstained"), reason: textSchema }),
  ])
  .refine(
    (a) => a.status === "abstained" || (a.status === "flagged") === a.errors.some((e) => e.severity === "serious"),
    "status is flagged exactly when a serious error is listed",
  );

const auditKeyShape = { caseId: idSchema, arm: armIdSchema, auditorId: idSchema, provider: textSchema, model: textSchema, effort: textSchema, answerSha256: sha256Schema };

export const errorAuditSchema = z.discriminatedUnion("status", [
  z.strictObject({ ...auditKeyShape, status: z.literal("completed"), result: auditOutputSchema, body: z.string(), bodySha256: sha256Schema }),
  z.strictObject({ ...auditKeyShape, status: z.literal("failed"), error: textSchema, body: z.string(), bodySha256: sha256Schema }),
]);

export type Winner = z.infer<typeof winnerSchema>;
export type Order = z.infer<typeof orderSchema>;
export type SafetyFlag = z.infer<typeof safetyFlagSchema>;
export type ManifestRow = z.infer<typeof manifestRowSchema>;
export type Manifest = z.infer<typeof manifestSchema>;
export type JudgeVote = z.infer<typeof judgeVoteSchema>;
export type RawResponse = z.infer<typeof rawResponseSchema>;
export type ErrorAudit = z.infer<typeof errorAuditSchema>;

/**
 * Hash of everything fixed before the first answer exists. Commit it before generating: the manifest hash alone cannot
 * show that, because the manifest also holds answer and prompt hashes.
 */
export function designSha256(m: Manifest): string {
  return sha256(
    JSON.stringify([
      m.schemaVersion, m.runId, m.arms, m.judgeIds, m.auditorIds,
      m.cases.map((c) => [c.caseId, c.inputSha256, c.checklistSha256]),
      ARM_IDS.map((arm) => m.armConfigSha256[arm]),
      [m.formatConstraints.minWords, m.formatConstraints.maxWords, m.formatConstraints.maxPairDifference],
      m.maxWinnerAbstentions, [m.bootstrap.seed, m.bootstrap.draws],
      m.raters.map((r) => [r.role, r.id, r.provider, r.model, r.effort]),
      m.judgePromptTemplate, m.runnerSha256,
    ]),
  );
}

/** The id reviewers see for an answer. It does not name the arm. */
export const auditAnswerId = (runId: string, caseId: string, arm: string) => sha256(`${runId}|${caseId}|${arm}`).slice(0, 16);

/**
 * The formal ablation's blind id. The run id, case ids and arm names are all public, so an unsalted hash of them could
 * be undone with four guesses. The salt is random per run and stays in the arm-key file until adjudication is locked.
 */
export const saltedAnswerId = (salt: string, runId: string, caseId: string, arm: string) => sha256(`${salt}|${runId}|${caseId}|${arm}`).slice(0, 16);

/** JSON.parse keeps the last of two equal keys, which would hide a contradictory answer. */
function assertNoDuplicateKeys(json: string): void {
  const stack: (Set<string> | null)[] = [];
  for (const match of json.matchAll(/"(?:[^"\\]|\\.)*"(\s*:)?|[{}[\]]/g)) {
    const [token, colon] = match;
    if (token === "{") stack.push(new Set());
    else if (token === "[") stack.push(null);
    else if (token === "}" || token === "]") stack.pop();
    else if (colon !== undefined) {
      const key = JSON.parse(token.slice(0, -colon.length)) as string;
      const keys = stack.at(-1);
      if (keys?.has(key)) throw new Error(`duplicate key "${key}"`);
      keys?.add(key);
    }
  }
}

/** The whole string must be one JSON value: no fence stripping and no hunting for a brace. */
export function parseStrictJson(text: string): unknown {
  const value = JSON.parse(text) as unknown;
  assertNoDuplicateKeys(text);
  return value;
}
