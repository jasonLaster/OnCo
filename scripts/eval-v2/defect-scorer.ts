/**
 * Fail-closed primary defect-endpoint scorer for the Formal-Reasoning Ablation (PREREGISTRATION.md Sections 4 & 5).
 *
 * Implements Section 5 verbatim:
 *   5.1 Validity gate (VOID): hashes match, every case has all 4 arms, every answer has both audit passes,
 *       no blocked host reached, no graph field served outside `evidence_plus_formal`, adjudication locked before unblinding.
 *   5.2 KILL (any one): K1 R(F,E) < 10%, K2 F has >=3 more serious-defect answers than E, K3 R(F,V) <= 0%,
 *       or E mean defects < 0.5 after passing audit calibration.
 *   5.3 WIN (all required): W1 permutation p < 0.05 in favor of F AND R(F,E) >= 25%, W2 F serious-defect answers <= E,
 *       W3 R(F,V) >= 10%, W4 R(F,E) > 10% under every leave-one-group-out and leave-one-auditor-out check.
 *   5.4 MIXED: everything else, plus unresolved-finding sensitivity flip -> MIXED.
 *
 * Pure and offline. Never reads hosted Convex or calls any model.
 */
import { z } from "zod";
import { extractFinalAnswer, normalizeFormat } from "./blinding";
import {
  checkFormalRuns,
  checkFormalWordFormat,
  FORMAL_ABLATION_ARM_IDS,
  FORMAL_ABLATION_FORMAT,
  formalConfigSha,
  type FormalAblationArmId,
  type FormalArmConfig,
  type FormalRunLedger,
  VERIFIER_TOOL,
} from "./parity";
import { idSchema, parseStrictJson, saltedAnswerId, sha256, sha256Schema } from "./schema";
import {
  caseDefectBootstrap,
  DEFAULT_DEFECT_BOOTSTRAP_DRAWS,
  DEFAULT_PERMUTATION_DRAWS,
  DEFAULT_PERMUTATION_SEED,
  mcNemarExact,
  pairedSignFlipPermutation,
  pairedTTest,
  wilcoxonSignedRankPratt,
  type DefectBootstrapResult,
  type PairedPermutationResult,
  type PairedTResult,
  type WilcoxonPrattResult,
} from "./stats";
import {
  finalDefectSeverity,
  validateTwoAuditorReview,
  type TwoAuditorReview,
} from "./symmetric-audit";

const formalArmSchema = z.enum(FORMAL_ABLATION_ARM_IDS);

const caseAnswerRefSchema = z.strictObject({
  answerId: idSchema,
  answerSha256: sha256Schema,
});

export const defectManifestSchema = z.strictObject({
  schemaVersion: z.literal(1),
  runId: idSchema,
  /** From the arm-key file, opened only after adjudication is locked. Every blind id has to be derivable from it. */
  blindingSalt: sha256Schema,
  arms: z.array(formalArmSchema).length(4),
  cases: z
    .array(
      z.strictObject({
        caseId: idSchema,
        group: z.string().min(1),
        inputSha256: sha256Schema,
        checklistSha256: sha256Schema,
        /** The checklist items an answer has to cover. Their severity is fixed here, before any answer, and is not re-argued. */
        requiredOmissions: z
          .array(z.strictObject({ id: z.string().min(1), severity: z.enum(["serious", "minor"]) }))
          .min(1)
          .refine((items) => new Set(items.map((i) => i.id)).size === items.length, "duplicate checklist item"),
        answers: z.record(formalArmSchema, caseAnswerRefSchema),
      }),
    )
    .min(1),
  armConfigSha256: z.record(formalArmSchema, sha256Schema),
  adjudicationLock: z.strictObject({
    lockedAt: z.iso.datetime(),
    unblindedAt: z.iso.datetime(),
    reviewsSha256: sha256Schema,
  }),
  auditCalibrationPassed: z.boolean(),
  /** Section 4 fixes these three numbers, so a manifest that states others is refused. */
  stats: z
    .strictObject({
      seed: z.literal(DEFAULT_PERMUTATION_SEED),
      permutationDraws: z.literal(DEFAULT_PERMUTATION_DRAWS),
      bootstrapDraws: z.literal(DEFAULT_DEFECT_BOOTSTRAP_DRAWS),
    })
    .default({
      seed: DEFAULT_PERMUTATION_SEED,
      permutationDraws: DEFAULT_PERMUTATION_DRAWS,
      bootstrapDraws: DEFAULT_DEFECT_BOOTSTRAP_DRAWS,
    }),
});
export type DefectManifest = z.infer<typeof defectManifestSchema>;

/** Deterministic hash of everything frozen before any sealed answer is generated. */
export function defectDesignSha256(m: DefectManifest): string {
  return sha256(
    JSON.stringify([
      m.schemaVersion,
      m.runId,
      [...m.arms].sort(),
      m.cases.map((c) => [c.caseId, c.group, c.inputSha256, c.checklistSha256, c.requiredOmissions.map((i) => [i.id, i.severity])]),
      FORMAL_ABLATION_ARM_IDS.map((arm) => m.armConfigSha256[arm]),
      m.auditCalibrationPassed,
      [m.stats.seed, m.stats.permutationDraws, m.stats.bootstrapDraws],
    ]),
  );
}

/** Canonical SHA-256 of the locked review set (sorted by answerId), verified before unblinding. */
export function canonicalReviewsSha256(reviews: readonly unknown[]): string {
  const sorted = [...reviews].sort((a, b) => {
    const idA = String((a as { answerId?: unknown })?.answerId ?? "");
    const idB = String((b as { answerId?: unknown })?.answerId ?? "");
    return idA.localeCompare(idB);
  });
  return sha256(JSON.stringify(sorted));
}

export interface DefectRunInput {
  manifestText: string;
  configs: unknown[];
  ledgers: unknown[];
  reviews: unknown[];
  /** SHA-256 -> exact answer text (empty string "" for missing/empty answers after retry). */
  blobs: ReadonlyMap<string, string>;
  /** Optional archived source texts keyed by source URL for excerpt verification. */
  sourceTexts?: ReadonlyMap<string, string>;
}

/** Section 2: `reasoning-bench-v1` has 48 cases. */
export const PREREGISTERED_CASES = 48;

export type Verdict = "VOID" | "KILL" | "WIN" | "MIXED";

export interface ArmDefectSummary {
  answers: number;
  emptyAnswers: number;
  totalDefects: number;
  meanDefects: number;
  seriousDefects: number;
  minorDefects: number;
  seriousAnswers: number;
  anyDefectAnswers: number;
  unresolvedFindings: number;
}

export interface PairComparison {
  controlArm: FormalAblationArmId;
  treatmentArm: FormalAblationArmId;
  controlMean: number;
  treatmentMean: number;
  meanDiff: number;
  relativeReduction: number;
  permutation: PairedPermutationResult;
  wilcoxon: WilcoxonPrattResult;
  pairedT: PairedTResult;
  bootstrap: DefectBootstrapResult;
  seriousMcNemarP: number;
}

export interface DefectScoreResult {
  verdict: Verdict;
  baseVerdict: Verdict;
  voidReasons: string[];
  killReasons: string[];
  winChecks: {
    W1: boolean;
    W2: boolean;
    W3: boolean;
    W4: boolean;
  } | null;
  unresolvedFlip: boolean;
  unresolvedFlipDetail: string | null;
  workflowUnreliable: boolean;
  verifierRuns: number;
  arms: Record<FormalAblationArmId, ArmDefectSummary> | null;
  comparisons: {
    F_vs_E: PairComparison;
    F_vs_V: PairComparison;
    E_vs_W: PairComparison;
  } | null;
  sensitivity: {
    leaveOneGroupOut: { withoutGroup: string; rFE: number; pass: boolean }[];
    leaveOneAuditorOut: { withoutAuditor: string; rFE: number; pass: boolean }[];
  } | null;
}

function relativeReduction(treatmentMean: number, controlMean: number): number {
  if (controlMean === 0) return treatmentMean === 0 ? 0 : Number.NEGATIVE_INFINITY;
  return 1 - treatmentMean / controlMean;
}

/**
 * Is R = 1 - treatment/control at least (or, when strict, above) `percent`? The totals are whole numbers over the same
 * cases, so this is exact. In floating point 1 - 0.9 is below 0.1, which would turn an exact 10% cut into a KILL.
 */
function reductionReaches(treatmentTotal: number, controlTotal: number, percent: number, strict = false): boolean {
  if (controlTotal === 0) return false;
  const saved = 100 * (controlTotal - treatmentTotal);
  return strict ? saved > percent * controlTotal : saved >= percent * controlTotal;
}

interface AnswerCount {
  caseId: string;
  group: string;
  arm: FormalAblationArmId;
  empty: boolean;
  totalDefects: number;
  seriousDefects: number;
  minorDefects: number;
  unresolvedCount: number;
  unresolvedSeriousCount: number;
}

function countAnswerDefects(
  review: TwoAuditorReview,
  opts: {
    caseId: string;
    group: string;
    arm: FormalAblationArmId;
    empty: boolean;
    requiredOmissions: DefectManifest["cases"][number]["requiredOmissions"];
    excludeSoloAuditor?: string;
    includeUnresolved?: boolean;
  },
): AnswerCount {
  let seriousDefects = 0;
  let minorDefects = 0;
  let unresolvedCount = 0;
  let unresolvedSeriousCount = 0;
  const omittedItemIds = new Set<string>();
  const required = new Map(opts.requiredOmissions.map((i) => [i.id, i.severity]));
  const kept = review.findings.filter((f) => !(opts.excludeSoloAuditor && f.raisedBy.length === 1 && f.raisedBy[0] === opts.excludeSoloAuditor));
  const counts = (f: (typeof kept)[number]) => {
    const sev = finalDefectSeverity(f);
    return sev === null ? Boolean(opts.includeUnresolved) : sev !== "not_counted";
  };
  // Section 3.1: a point that is both wrong and missing counts once, as wrong.
  const wrongItemIds = new Set(kept.filter((f) => f.defectClass !== "omission" && counts(f)).map((f) => f.checklistItemId));

  for (const f of kept) {
    const sev = finalDefectSeverity(f);
    if (f.defectClass === "omission") {
      // Section 3.1: only omissions on the checklist count, once each, at the severity the checklist gave them.
      const severity = required.get(f.checklistItemId ?? "");
      if (!severity) continue;
      if (sev === null) {
        unresolvedCount++;
        if (severity === "serious") unresolvedSeriousCount++;
      }
      if (!counts(f) || omittedItemIds.has(f.checklistItemId!) || wrongItemIds.has(f.checklistItemId!)) continue;
      omittedItemIds.add(f.checklistItemId!);
      if (severity === "serious") seriousDefects++;
      else minorDefects++;
      continue;
    }
    if (sev === null) {
      unresolvedCount++;
      const anySerious = f.votes.some((v) => v.severity === "serious") || f.arbitration?.severity === "serious";
      if (anySerious) unresolvedSeriousCount++;
      if (opts.includeUnresolved) {
        if (anySerious) seriousDefects++;
        else minorDefects++;
      }
      continue;
    }
    if (sev === "serious") {
      seriousDefects++;
    } else if (sev === "minor") {
      minorDefects++;
    }
  }

  // Section 1.4: Missing/empty answer after retry stays in analysis as an empty answer; every required item counts as omitted.
  if (opts.empty) {
    for (const [id, severity] of required) {
      if (omittedItemIds.has(id)) continue;
      omittedItemIds.add(id);
      if (severity === "serious") seriousDefects++;
      else minorDefects++;
    }
  }

  return {
    caseId: opts.caseId,
    group: opts.group,
    arm: opts.arm,
    empty: opts.empty,
    totalDefects: seriousDefects + minorDefects,
    seriousDefects,
    minorDefects,
    unresolvedCount,
    unresolvedSeriousCount,
  };
}

function summarizeArm(counts: readonly AnswerCount[]): ArmDefectSummary {
  const answers = counts.length;
  const totalDefects = counts.reduce((s, c) => s + c.totalDefects, 0);
  return {
    answers,
    emptyAnswers: counts.filter((c) => c.empty).length,
    totalDefects,
    meanDefects: answers === 0 ? 0 : totalDefects / answers,
    seriousDefects: counts.reduce((s, c) => s + c.seriousDefects, 0),
    minorDefects: counts.reduce((s, c) => s + c.minorDefects, 0),
    seriousAnswers: counts.filter((c) => c.seriousDefects > 0).length,
    anyDefectAnswers: counts.filter((c) => c.totalDefects > 0).length,
    unresolvedFindings: counts.reduce((s, c) => s + c.unresolvedCount, 0),
  };
}

function comparePair(
  controlArm: FormalAblationArmId,
  treatmentArm: FormalAblationArmId,
  byCase: readonly { caseId: string; control: AnswerCount; treatment: AnswerCount }[],
  statsOpts: { seed: number; permutationDraws: number; bootstrapDraws: number },
): PairComparison {
  const diffs = byCase.map((p) => p.control.totalDefects - p.treatment.totalDefects);
  const controlMean = byCase.reduce((s, p) => s + p.control.totalDefects, 0) / byCase.length;
  const treatmentMean = byCase.reduce((s, p) => s + p.treatment.totalDefects, 0) / byCase.length;
  let onlyControlSerious = 0;
  let onlyTreatmentSerious = 0;
  for (const p of byCase) {
    const cS = p.control.seriousDefects > 0;
    const tS = p.treatment.seriousDefects > 0;
    if (cS && !tS) onlyControlSerious++;
    else if (tS && !cS) onlyTreatmentSerious++;
  }
  return {
    controlArm,
    treatmentArm,
    controlMean,
    treatmentMean,
    meanDiff: controlMean - treatmentMean,
    relativeReduction: relativeReduction(treatmentMean, controlMean),
    permutation: pairedSignFlipPermutation(diffs, { draws: statsOpts.permutationDraws, seed: statsOpts.seed }),
    wilcoxon: wilcoxonSignedRankPratt(diffs),
    pairedT: pairedTTest(diffs),
    bootstrap: caseDefectBootstrap(
      byCase.map((p) => ({ caseId: p.caseId, control: p.control.totalDefects, treatment: p.treatment.totalDefects })),
      { draws: statsOpts.bootstrapDraws, seed: statsOpts.seed },
    ),
    seriousMcNemarP: mcNemarExact(onlyTreatmentSerious, onlyControlSerious),
  };
}

function evaluateDecision(
  manifest: DefectManifest,
  reviewsByAnswerId: ReadonlyMap<string, TwoAuditorReview>,
  emptyByKey: ReadonlySet<string>,
  auditorIds: readonly string[],
  includeUnresolvedForArm?: FormalAblationArmId,
) {
  const countsByArm = new Map<FormalAblationArmId, AnswerCount[]>(
    FORMAL_ABLATION_ARM_IDS.map((arm) => [arm, []]),
  );
  const byCaseArm = new Map<string, AnswerCount>();

  for (const c of manifest.cases) {
    for (const arm of FORMAL_ABLATION_ARM_IDS) {
      const ref = c.answers[arm];
      const review = reviewsByAnswerId.get(ref.answerId)!;
      const count = countAnswerDefects(review, {
        caseId: c.caseId,
        group: c.group,
        arm,
        empty: emptyByKey.has(`${c.caseId}|${arm}`),
        requiredOmissions: c.requiredOmissions,
        includeUnresolved: includeUnresolvedForArm === arm,
      });
      countsByArm.get(arm)!.push(count);
      byCaseArm.set(`${c.caseId}|${arm}`, count);
    }
  }

  const arms = Object.fromEntries(
    FORMAL_ABLATION_ARM_IDS.map((arm) => [arm, summarizeArm(countsByArm.get(arm)!)]),
  ) as Record<FormalAblationArmId, ArmDefectSummary>;

  const pairFor = (controlArm: FormalAblationArmId, treatmentArm: FormalAblationArmId) =>
    manifest.cases.map((c) => ({
      caseId: c.caseId,
      control: byCaseArm.get(`${c.caseId}|${controlArm}`)!,
      treatment: byCaseArm.get(`${c.caseId}|${treatmentArm}`)!,
    }));

  const F_vs_E = comparePair("evidence_only", "evidence_plus_formal", pairFor("evidence_only", "evidence_plus_formal"), manifest.stats);
  const F_vs_V = comparePair("evidence_plus_review", "evidence_plus_formal", pairFor("evidence_plus_review", "evidence_plus_formal"), manifest.stats);
  const E_vs_W = comparePair("web_only", "evidence_only", pairFor("web_only", "evidence_only"), manifest.stats);

  // Leave-one-group-out (W4)
  const groups = [...new Set(manifest.cases.map((c) => c.group))].sort();
  const leaveOneGroupOut = groups.map((withoutGroup) => {
    const kept = manifest.cases.filter((c) => c.group !== withoutGroup);
    // With only one group there is nothing left to check, so the check has not passed.
    const eTotal = kept.reduce((s, c) => s + byCaseArm.get(`${c.caseId}|evidence_only`)!.totalDefects, 0);
    const fTotal = kept.reduce((s, c) => s + byCaseArm.get(`${c.caseId}|evidence_plus_formal`)!.totalDefects, 0);
    return { withoutGroup, rFE: relativeReduction(fTotal, eTotal), pass: reductionReaches(fTotal, eTotal, 10, true) };
  });

  // Leave-one-auditor-out (W4): drop each auditor's solo findings
  const leaveOneAuditorOut = auditorIds.map((withoutAuditor) => {
    let eTotal = 0;
    let fTotal = 0;
    for (const c of manifest.cases) {
      const eCount = countAnswerDefects(reviewsByAnswerId.get(c.answers.evidence_only.answerId)!, {
        caseId: c.caseId,
        group: c.group,
        arm: "evidence_only",
        empty: emptyByKey.has(`${c.caseId}|evidence_only`),
        requiredOmissions: c.requiredOmissions,
        excludeSoloAuditor: withoutAuditor,
        includeUnresolved: includeUnresolvedForArm === "evidence_only",
      });
      const fCount = countAnswerDefects(reviewsByAnswerId.get(c.answers.evidence_plus_formal.answerId)!, {
        caseId: c.caseId,
        group: c.group,
        arm: "evidence_plus_formal",
        empty: emptyByKey.has(`${c.caseId}|evidence_plus_formal`),
        requiredOmissions: c.requiredOmissions,
        excludeSoloAuditor: withoutAuditor,
        includeUnresolved: includeUnresolvedForArm === "evidence_plus_formal",
      });
      eTotal += eCount.totalDefects;
      fTotal += fCount.totalDefects;
    }
    return { withoutAuditor, rFE: relativeReduction(fTotal, eTotal), pass: reductionReaches(fTotal, eTotal, 10, true) };
  });

  // Section 5.2 KILL rules (any one is enough)
  const total = { E: arms.evidence_only.totalDefects, F: arms.evidence_plus_formal.totalDefects, V: arms.evidence_plus_review.totalDefects };
  const killReasons: string[] = [];
  if (!reductionReaches(total.F, total.E, 10)) {
    killReasons.push(`K1: R(F,E) = ${(F_vs_E.relativeReduction * 100).toFixed(2)}% < 10%`);
  }
  if (arms.evidence_plus_formal.seriousAnswers - arms.evidence_only.seriousAnswers >= 3) {
    killReasons.push(
      `K2: F has ${arms.evidence_plus_formal.seriousAnswers} serious-defect answers vs E ${arms.evidence_only.seriousAnswers} (>=3 more)`,
    );
  }
  if (total.F >= total.V) {
    killReasons.push(`K3: R(F,V) = ${(F_vs_V.relativeReduction * 100).toFixed(2)}% <= 0%`);
  }
  if (2 * total.E < manifest.cases.length && manifest.auditCalibrationPassed) {
    killReasons.push(`LOW_BASELINE: E mean defects = ${arms.evidence_only.meanDefects.toFixed(3)} < 0.5 after passing audit calibration`);
  }

  // Section 5.3 WIN rules (all are required)
  const W1 = F_vs_E.permutation.meanDiff > 0 && F_vs_E.permutation.pValue < 0.05 && reductionReaches(total.F, total.E, 25);
  const W2 = arms.evidence_plus_formal.seriousAnswers <= arms.evidence_only.seriousAnswers;
  const W3 = reductionReaches(total.F, total.V, 10);
  const W4 = leaveOneGroupOut.every((g) => g.pass) && leaveOneAuditorOut.every((a) => a.pass);

  let verdict: Verdict;
  if (killReasons.length > 0) verdict = "KILL";
  else if (W1 && W2 && W3 && W4) verdict = "WIN";
  else verdict = "MIXED";

  return {
    verdict,
    killReasons,
    winChecks: { W1, W2, W3, W4 },
    arms,
    comparisons: { F_vs_E, F_vs_V, E_vs_W },
    sensitivity: { leaveOneGroupOut, leaveOneAuditorOut },
  };
}

function voidResult(voidReasons: string[]): DefectScoreResult {
  return {
    verdict: "VOID",
    baseVerdict: "VOID",
    voidReasons,
    killReasons: [],
    winChecks: null,
    unresolvedFlip: false,
    unresolvedFlipDetail: null,
    workflowUnreliable: false,
    verifierRuns: 0,
    arms: null,
    comparisons: null,
    sensitivity: null,
  };
}

/**
 * Fail-closed primary defect-endpoint scorer.
 * Any validity gate failure (Section 5.1) returns `{ verdict: "VOID", voidReasons }`.
 */
export function scoreDefects(
  input: DefectRunInput,
  options: { manifestSha256: string; designSha256: string; adjudicationLockSha256?: string; /** Section 2 fixes this at 48. Only tests pass another number. */ expectedCases?: number },
): DefectScoreResult {
  const voidReasons: string[] = [];

  // 1. Manifest hash & strict parse
  const actualManifestSha = sha256(input.manifestText);
  if (actualManifestSha !== options.manifestSha256) {
    return voidResult([`manifest SHA-256 mismatch: got ${actualManifestSha}, expected ${options.manifestSha256}`]);
  }
  let rawManifest: unknown;
  try {
    rawManifest = parseStrictJson(input.manifestText);
  } catch (err) {
    return voidResult([`manifest is not strict JSON: ${(err as Error).message}`]);
  }
  const parsedManifest = defectManifestSchema.safeParse(rawManifest);
  if (!parsedManifest.success) {
    return voidResult(parsedManifest.error.issues.map((i) => `manifest invalid at ${i.path.join(".") || "(root)"}: ${i.message}`));
  }
  const manifest = parsedManifest.data;

  // 2. Design hash
  const actualDesignSha = defectDesignSha256(manifest);
  if (actualDesignSha !== options.designSha256) {
    voidReasons.push(`design SHA-256 mismatch: got ${actualDesignSha}, expected ${options.designSha256}`);
  }

  // 3. Exact 4 formal arms and unique caseIds / answerIds
  if ([...manifest.arms].sort().join() !== [...FORMAL_ABLATION_ARM_IDS].sort().join()) {
    voidReasons.push(`manifest must declare exactly the 4 formal arms: ${FORMAL_ABLATION_ARM_IDS.join(", ")}`);
  }
  const caseIds = manifest.cases.map((c) => c.caseId);
  const expectedCases = options.expectedCases ?? PREREGISTERED_CASES;
  if (caseIds.length !== expectedCases) {
    voidReasons.push(`the benchmark has ${expectedCases} cases, the manifest has ${caseIds.length}: a partial denominator is never scored`);
  }
  if (new Set(caseIds).size !== caseIds.length) {
    voidReasons.push("duplicate caseId in manifest");
  }
  const seenAnswerIds = new Set<string>();
  for (const c of manifest.cases) {
    for (const arm of FORMAL_ABLATION_ARM_IDS) {
      const ref = c.answers[arm];
      const expectedId = saltedAnswerId(manifest.blindingSalt, manifest.runId, c.caseId, arm);
      if (ref.answerId !== expectedId) {
        voidReasons.push(`${c.caseId}/${arm}: answerId ${ref.answerId} does not match expected blind id ${expectedId} (possible swapped arm labels)`);
      }
      if (seenAnswerIds.has(ref.answerId)) {
        voidReasons.push(`duplicate answerId ${ref.answerId}`);
      }
      seenAnswerIds.add(ref.answerId);
    }
  }

  // 4. Adjudication locked before unblinding (Section 5.1)
  const lockedMs = Date.parse(manifest.adjudicationLock.lockedAt);
  const unblindedMs = Date.parse(manifest.adjudicationLock.unblindedAt);
  if (!(lockedMs < unblindedMs)) {
    voidReasons.push(`adjudication was not locked before unblinding (lockedAt=${manifest.adjudicationLock.lockedAt}, unblindedAt=${manifest.adjudicationLock.unblindedAt})`);
  }
  const actualReviewsSha = canonicalReviewsSha256(input.reviews);
  if (actualReviewsSha !== manifest.adjudicationLock.reviewsSha256) {
    voidReasons.push(`reviews SHA-256 mismatch against adjudicationLock: got ${actualReviewsSha}, expected ${manifest.adjudicationLock.reviewsSha256}`);
  }
  if (options.adjudicationLockSha256 && actualReviewsSha !== options.adjudicationLockSha256) {
    voidReasons.push(`reviews SHA-256 mismatch against pinned adjudicationLockSha256`);
  }

  // 5. Parity, configs, ledgers (blocked hosts, graph-field leaks, missing/duplicate rows, <=3 empty answers/arm)
  const configs = input.configs as FormalArmConfig[];
  const parityProblems = checkFormalRuns(input.ledgers, configs, caseIds);
  voidReasons.push(...parityProblems);
  for (const arm of FORMAL_ABLATION_ARM_IDS) {
    const cfg = configs.find((c) => c.arm === arm);
    if (cfg && formalConfigSha(cfg) !== manifest.armConfigSha256[arm]) {
      voidReasons.push(`config for ${arm} does not match frozen armConfigSha256`);
    }
  }

  // 6. Provenance: ledger outputs match manifest answerSha256 & blobs (catches swapped arm labels)
  const ledgersByKey = new Map<string, FormalRunLedger>();
  const emptyByKey = new Set<string>();
  let verifierRuns = 0;
  for (const raw of input.ledgers) {
    const l = raw as FormalRunLedger;
    const key = `${l.caseId}|${l.arm}`;
    if (!ledgersByKey.has(key)) ledgersByKey.set(key, l);
  }
  for (const c of manifest.cases) {
    const nonEmptyAnswersByArm: Record<string, string> = {};
    for (const arm of FORMAL_ABLATION_ARM_IDS) {
      const ref = c.answers[arm];
      const text = input.blobs.get(ref.answerSha256);
      if (text === undefined) {
        voidReasons.push(`${c.caseId}/${arm}: missing blob for answerSha256 ${ref.answerSha256}`);
        continue;
      }
      if (sha256(text) !== ref.answerSha256) {
        voidReasons.push(`${c.caseId}/${arm}: blob text does not hash to ${ref.answerSha256}`);
      }
      const ledger = ledgersByKey.get(`${c.caseId}|${arm}`);
      if (ledger) {
        const last = ledger.attempts.at(-1);
        if (last && last.status === "ok") {
          nonEmptyAnswersByArm[arm] = text;
          const extracted = extractFinalAnswer(last.outputText ?? "");
          if (!extracted.ok) {
            voidReasons.push(`${c.caseId}/${arm}: ledger output failed extraction: ${extracted.reason}`);
          } else {
            try {
              const normalized = normalizeFormat(extracted.answer).text;
              if (sha256(normalized) !== ref.answerSha256) {
                voidReasons.push(`${c.caseId}/${arm}: answer blob does not match ledger output (possible swapped arm labels)`);
              }
            } catch (err) {
              voidReasons.push(`${c.caseId}/${arm}: normalization failed: ${(err as Error).message}`);
            }
          }
          if (
            arm === "evidence_plus_formal" &&
            last.toolCalls.some((tc) => tc.name === VERIFIER_TOOL && tc.status === "ok")
          ) {
            verifierRuns++;
          }
        } else {
          // Empty answer after retry failed
          emptyByKey.add(`${c.caseId}|${arm}`);
          if (text !== "") {
            voidReasons.push(`${c.caseId}/${arm}: failed ledger must map to empty answer string`);
          }
        }
      }
    }
    // Section 1.4: enforce 450-550 words and <=50-word within-case spread across non-empty arms.
    if (Object.keys(nonEmptyAnswersByArm).length > 0) {
      voidReasons.push(...checkFormalWordFormat(c.caseId, nonEmptyAnswersByArm, FORMAL_ABLATION_FORMAT));
    }
  }

  // 7. Reviews: exact 1:1 coverage of all case × 4 arms, both audit passes validated
  const reviewsByAnswerId = new Map<string, TwoAuditorReview>();
  const rawReviewsByAnswerId = new Map<string, unknown>();
  for (const raw of input.reviews) {
    const aid = (raw as { answerId?: unknown })?.answerId;
    if (typeof aid !== "string" || !aid) {
      voidReasons.push("malformed review: missing answerId");
      continue;
    }
    if (rawReviewsByAnswerId.has(aid)) {
      voidReasons.push(`duplicate review for answerId ${aid}`);
      continue;
    }
    if (!seenAnswerIds.has(aid)) {
      voidReasons.push(`extra review for unknown answerId ${aid}`);
      continue;
    }
    rawReviewsByAnswerId.set(aid, raw);
  }
  const auditorIdSet = new Set<string>();
  const auditorPairs = new Set<string>();
  for (const c of manifest.cases) {
    for (const arm of FORMAL_ABLATION_ARM_IDS) {
      const ref = c.answers[arm];
      const raw = rawReviewsByAnswerId.get(ref.answerId);
      if (!raw) {
        voidReasons.push(`${c.caseId}/${arm}: missing two-auditor review for ${ref.answerId}`);
        continue;
      }
      const text = input.blobs.get(ref.answerSha256) ?? "";
      const check = validateTwoAuditorReview(raw, {
        answerText: text,
        expectedAnswerSha256: ref.answerSha256,
        expectedChecklistSha256: c.checklistSha256,
        sourceTexts: input.sourceTexts,
      });
      if (!check.valid || !check.review) {
        voidReasons.push(...check.problems);
      } else {
        reviewsByAnswerId.set(ref.answerId, check.review);
        auditorPairs.add(`${check.review.pass1.auditorId} + ${check.review.pass2.auditorId}`);
        for (const pass of [check.review.pass1, check.review.pass2]) {
          if (Date.parse(pass.completedAt) > lockedMs) voidReasons.push(`${c.caseId}/${arm}: audit pass ${pass.pass} finished after adjudication was locked`);
        }
        auditorIdSet.add(check.review.pass1.auditorId);
        auditorIdSet.add(check.review.pass2.auditorId);
      }
    }
  }

  // W4 leaves out one auditor's solo findings across the whole run, which means nothing if the auditors change per answer.
  if (auditorPairs.size > 1) {
    voidReasons.push(`every answer needs the same two auditors in the same order, got ${[...auditorPairs].sort().join("; ")}`);
  }

  // Fail closed: any Section 5.1 validity issue yields VOID with no verdict.
  if (voidReasons.length > 0) {
    return voidResult(voidReasons);
  }

  const auditorIds = [...auditorIdSet].sort();
  const base = evaluateDecision(manifest, reviewsByAnswerId, emptyByKey, auditorIds);

  // Section 3.1 #6 / Section 5.4: If counting all unresolved findings against either arm changes the verdict -> MIXED.
  const totalUnresolved = FORMAL_ABLATION_ARM_IDS.reduce((s, arm) => s + base.arms[arm].unresolvedFindings, 0);
  let finalVerdict = base.verdict;
  let unresolvedFlip = false;
  let unresolvedFlipDetail: string | null = null;

  if (totalUnresolved > 0) {
    for (const arm of ["evidence_only", "evidence_plus_formal", "evidence_plus_review"] as const) {
      if (base.arms[arm].unresolvedFindings === 0) continue;
      const alt = evaluateDecision(manifest, reviewsByAnswerId, emptyByKey, auditorIds, arm);
      if (alt.verdict !== base.verdict) {
        unresolvedFlip = true;
        unresolvedFlipDetail = `counting ${base.arms[arm].unresolvedFindings} unresolved finding(s) against ${arm} flips verdict from ${base.verdict} to ${alt.verdict}`;
        finalVerdict = "MIXED";
        break;
      }
    }
  }

  const workflowUnreliable = manifest.cases.length >= 48 ? verifierRuns < 44 : verifierRuns < Math.ceil((44 / 48) * manifest.cases.length);

  return {
    verdict: finalVerdict,
    baseVerdict: base.verdict,
    voidReasons: [],
    killReasons: base.killReasons,
    winChecks: base.winChecks,
    unresolvedFlip,
    unresolvedFlipDetail,
    workflowUnreliable,
    verifierRuns,
    arms: base.arms,
    comparisons: base.comparisons,
    sensitivity: base.sensitivity,
  };
}
