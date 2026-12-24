/**
 * Export audited, releasable trial protocol specs (Schema v3, TS-SERVE) to Convex `trialSpecs`.
 *
 * Releasable (exported):
 *   - Code-copied registry values (`src === "registry"`, `code === true`) audited OK or P2.
 *   - Registry-quoted model values (`src === "registry"`, `!code`) audited OK or P2.
 *   - Decision gates (`src === "edition"`, `path === "gate"`) audited OK or P2 whose pivotal rule survives.
 *
 * Held / excluded (NEVER exported):
 *   - Paper-quoted model values (`src === "paper"`, regardless of audit grade — held per manager ruling).
 *   - Any value rejected by a gate (absent from spec) or by audit (`grade` not in OK/P2, including P1 and missing).
 *
 * Usage:
 *   node_modules/.bin/tsx scripts/trial-specs/export.ts --waves ~/onco-evals/trial-specs/waves --dry-run
 *   node_modules/.bin/tsx scripts/trial-specs/export.ts --waves ~/onco-evals/trial-specs/waves --apply [--config FILE] [--allow-remote] [--prune]
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";
import { createRpcClient, loadConfig, sha256Hex } from "../../packages/convex-mirror/src/client";
import type { DecisionGate } from "../../src/lib/reasoning/argument-schema";
import { AuthoredProtocolSpecSchema, protocolSpecNumberGrounding, type ProtocolSpec } from "../../src/lib/reasoning/protocol-spec";
import { assemble, type Reading, type Value } from "./assemble";
import type { Input } from "./inputs";
import {
  extractPassageForPointer,
  passageDedupKey,
  withheldTopic,
  type PassageOmissionReason,
  type PassageTopic,
  type TrialSpecPassage,
} from "./passages";
import { without } from "./wave";

export type { PassageOmissionReason, PassageTopic, TrialSpecPassage };

export type GradedValue = Value & { grade: string; cause?: string; why?: string };

export type ValueDisposition =
  | "code-copied"
  | "registry-model"
  | "gate"
  | "held-paper-model"
  | "rejected-or-ungraded";

export type StoredTrialSpecValue = {
  path: string;
  value: unknown;
  fillMethod: "code-copied" | "registry-model";
  sourceIndex: number;
  grade: "OK" | "P2";
};

export type TrialSpecPayload = {
  specId: string;
  trialId: string;
  nctId?: string;
  studyLabel: string;
  authorityKind: string;
  gateStrength: string;
  wave: string;
  spec: ProtocolSpec;
  values: StoredTrialSpecValue[];
  /** Absent when there are none, so rows without passages keep their bytes. */
  passages?: TrialSpecPassage[];
  gaps: string[];
  gate?: DecisionGate;
  summary: {
    codeCopied: number;
    registryModel: number;
    heldPaperModel: number;
    rejectedOrUngraded: number;
    gateDropped: number;
  };
};

export type TrialSpecRow = {
  trialId: string;
  nctId?: string;
  studyLabel: string;
  authorityKind: string;
  gateStrength: string;
  wave: string;
  codeValueCount: number;
  modelValueCount: number;
  heldValueCount: number;
  rejectedValueCount: number;
  hasGate: boolean;
  sha256: string;
  payloadJson: string;
};

export type SpecFile = {
  spec?: ProtocolSpec;
  gate?: DecisionGate;
  gaps?: string[];
  dropped?: { field: string; why: string; quote?: string }[];
};

const INDEXED = /^(.*)\[(\d+)\]$/;
const REGISTRY_URL_PREFIX = "https://clinicaltrials.gov/";

/**
 * Leading negation on an `excluded` criterion (e.g. "6.1 No history of other malignancy...") would invert meaning
 * when rendered under an "Excluded" label. Omit these rather than flip their sense.
 */
const LEADING_NEGATED_EXCLUSION =
  /^\s*(?:[*•-]|\d+(?:\.\d+)*[.)]?|[a-z][.)])?\s*(?:(?:no|not|without|never|none)\b|free of\b|absence of\b|(?:(?:patients?|subjects?|participants?)\s+|there\s+)(?:(?:must|may|should|shall|will|can)\s+)?(?:not\b|cannot\b|(?:have|has|be)\s+(?:no|not|never)\b|with no\b|without\b))|\b(?:patients?|subjects?|participants?)\s+(?:must|should|shall|may)\s+(?:have\s+)?(?:no|not)\b/i;

export const valueKey = (v: Pick<Value, "trialId" | "path" | "value" | "quote">) =>
  JSON.stringify([v.trialId, v.path, v.value, v.quote]);

const stripIndices = (path: string) => path.replace(/\[\d+\]/g, "[]");

/** Index-insensitive key so values match across re-assembled runs and arm audits whose array indices shifted. */
export const semanticValueKey = (v: Pick<Value, "trialId" | "path" | "value" | "quote">) =>
  JSON.stringify([v.trialId, stripIndices(v.path), v.value, v.quote]);

export function isNegatedExclusionCriterion(path: string, value: unknown): boolean {
  if (!path.startsWith("diseaseGates.otherCriteria[") || !value || typeof value !== "object") return false;
  const obj = value as { requirement?: unknown; criterion?: unknown };
  if (obj.requirement !== "excluded" || typeof obj.criterion !== "string") return false;
  return LEADING_NEGATED_EXCLUSION.test(obj.criterion);
}

const PATIENT_GAP = /^(?:ecogMax|renal|cardiac|stage):|^No criterion is copied by code:|eligibility items were not copied:/i;

/**
 * Classes the schema cannot state faithfully (render audit, 23 Dec: 5 serious in 150). A schedule loses its cap, phase and
 * arm; a CNS policy loses its stability and steroid conditions; "operable" is also read from completed resections; and
 * "testing required" is also read from exclusion lists. Withheld until the schema and renderer carry the qualifier.
 */
export function isWithheldClass(path: string, value: unknown): boolean {
  return Boolean(withheldTopic(path, value));
}

/** Recursively find every non-batch `audit*.json` file under a directory and collect all semantic keys graded P1. */
export function collectRejectedAcrossAudits(roots: string[]): Set<string> {
  const rejected = new Set<string>();
  const visited = new Set<string>();
  const walk = (dir: string) => {
    const abs = resolve(dir);
    if (visited.has(abs) || !existsSync(abs)) return;
    visited.add(abs);
    for (const entry of readdirSync(abs, { withFileTypes: true })) {
      const full = join(abs, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/^audit.*\.json$/.test(entry.name) && !entry.name.includes("batch")) {
        try {
          const parsed = JSON.parse(readFileSync(full, "utf8")) as { items?: GradedValue[] };
          if (!Array.isArray(parsed.items)) continue;
          for (const item of parsed.items) {
            if (item && item.grade === "P1" && typeof item.trialId === "string" && typeof item.path === "string") {
              rejected.add(semanticValueKey(item));
            }
          }
        } catch {
          // Ignore unreadable non-audit JSON.
        }
      }
    }
  };
  for (const r of roots) walk(r);
  return rejected;
}

/** Classify one assembled value against the release rules. Fails closed on unknown src or grade. */
export function classifyValue(v: Value, grade: string | undefined): ValueDisposition {
  if (v.src === "paper") return "held-paper-model";
  if (!grade || (grade !== "OK" && grade !== "P2")) return "rejected-or-ungraded";
  if (v.src === "registry") return v.code ? "code-copied" : "registry-model";
  if (v.src === "edition" && v.path === "gate") return "gate";
  return "rejected-or-ungraded";
}

/** Recompute the post-removal path after `without(spec, gate, bad)` splices array elements. */
function movedPath(path: string, gone: Set<string>): string | undefined {
  let prefix = "";
  let next = "";
  for (const part of path.split(".")) {
    const m = INDEXED.exec(part);
    const name = m ? m[1] : part;
    const list = prefix + name;
    if (gone.has(prefix + part)) return undefined;
    const shift = m
      ? [...gone].filter(
          g => g.startsWith(list + "[") && /^\d+\]$/.test(g.slice(list.length + 1)) && parseInt(g.slice(list.length + 1), 10) < +m[2],
        ).length
      : 0;
    next += (next && ".") + (m ? `${name}[${+m[2] - shift}]` : name);
    prefix += part + ".";
  }
  return next;
}

/** Hard release invariant: throws if any held paper source or unapproved value would leak. */
export function assertReleasablePayload(payload: TrialSpecPayload): void {
  const parsed = AuthoredProtocolSpecSchema.safeParse(payload.spec);
  if (!parsed.success) {
    throw new Error(`${payload.trialId}: cleaned spec failed schema validation: ${parsed.error.issues[0]?.message}`);
  }
  const ungrounded = protocolSpecNumberGrounding(parsed.data);
  if (ungrounded.length > 0) {
    throw new Error(`${payload.trialId}: cleaned spec has ungrounded numbers: ${JSON.stringify(ungrounded)}`);
  }
  for (const s of payload.spec.sources) {
    if (!s.url.startsWith(REGISTRY_URL_PREFIX)) {
      throw new Error(`${payload.trialId}: non-registry source leaked into spec.sources: ${s.url}`);
    }
  }
  for (const v of payload.values) {
    if (v.fillMethod !== "code-copied" && v.fillMethod !== "registry-model") {
      throw new Error(`${payload.trialId}: invalid fillMethod on ${v.path}: ${String(v.fillMethod)}`);
    }
    if (v.grade !== "OK" && v.grade !== "P2") {
      throw new Error(`${payload.trialId}: unapproved audit grade on ${v.path}: ${String(v.grade)}`);
    }
    const src = payload.spec.sources[v.sourceIndex];
    if (!src || !src.url.startsWith(REGISTRY_URL_PREFIX)) {
      throw new Error(`${payload.trialId}: missing or non-registry source on values[${v.path}]: ${src?.url ?? "missing"}`);
    }
  }
  for (const p of payload.passages ?? []) {
    if (!p.sourceUrl.startsWith(REGISTRY_URL_PREFIX)) {
      throw new Error(`${payload.trialId}: non-registry source leaked into passages[${p.topic}]: ${p.sourceUrl}`);
    }
  }
}

export type PassageTraceEntry = {
  trialId: string;
  wave: string;
  topic: PassageTopic;
  pointerPath: string;
  pointerValue: unknown;
  pointerQuote: string;
  status: "emitted" | "deduped" | "omitted";
  omitReason?: PassageOmissionReason;
  passage?: TrialSpecPassage;
};

export type BuildRowResult =
  | {
      status: "releasable";
      row: TrialSpecRow;
      payload: TrialSpecPayload;
      passageTraces: PassageTraceEntry[];
    }
  | {
      status: "skipped";
      reason: "no-spec" | "unlandable";
      counts: {
        heldPaperModel: number;
        rejectedOrUngraded: number;
        gateDropped: number;
      };
    };

export type BuildRowOptions = {
  /** Semantic keys emitted by the CURRENT `assemble()` on saved `in/` and `out/` files. Values not in this set are dropped. */
  currentEmittedKeys?: Set<string>;
  /** Whether current `assemble()` still produces a spec at all. */
  currentHasSpec?: boolean;
  /** Whether current `assemble()` still emits a pivotal rule for the gate. */
  currentHasPivotal?: boolean;
  /** Semantic keys rejected (P1) by ANY audit run across all waves/arms. */
  rejectedInAnyAudit?: Set<string>;
  /** Saved registry input (`<wave>/in/<trialId>.json`) used to copy verbatim passages for withheld classes. */
  input?: Input;
};

/** Build one releasable `trialSpecs` row for a single trial, excluding all held and rejected values. */
export function buildTrialSpecRow(
  trialId: string,
  wave: string,
  specFile: SpecFile,
  trialValues: Value[],
  grades: Map<string, string>,
  opts: BuildRowOptions = {},
): BuildRowResult {
  const gateDropped = specFile.dropped?.length ?? 0;
  let heldPaperModel = 0;
  let rejectedOrUngraded = 0;

  if (!specFile.spec || opts.currentHasSpec === false) {
    return {
      status: "skipped",
      reason: "no-spec",
      counts: { heldPaperModel: 0, rejectedOrUngraded: 0, gateDropped },
    };
  }

  const badPaths: string[] = [];
  const surviving: { v: Value; fillMethod: "code-copied" | "registry-model"; grade: "OK" | "P2" }[] = [];
  const withheldPointers: { v: Value; topic: PassageTopic }[] = [];

  for (const v of trialValues) {
    const semKey = semanticValueKey(v);
    const grade = grades.get(valueKey(v));
    const disposition = classifyValue(v, grade);
    if (disposition === "held-paper-model") {
      heldPaperModel++;
      badPaths.push(v.path);
    } else if (disposition === "rejected-or-ungraded") {
      rejectedOrUngraded++;
      badPaths.push(v.path);
    } else if (opts.rejectedInAnyAudit?.has(semKey)) {
      rejectedOrUngraded++;
      badPaths.push(v.path);
    } else if (disposition === "gate") {
      if (opts.currentHasPivotal === false) {
        rejectedOrUngraded++;
        badPaths.push("gate");
      }
    } else if (opts.currentEmittedKeys && !opts.currentEmittedKeys.has(semKey)) {
      rejectedOrUngraded++;
      badPaths.push(v.path);
    } else if (isNegatedExclusionCriterion(v.path, v.value)) {
      rejectedOrUngraded++;
      badPaths.push(v.path);
    } else if (withheldTopic(v.path, v.value)) {
      rejectedOrUngraded++;
      badPaths.push(v.path);
      if (disposition === "code-copied" || disposition === "registry-model") {
        withheldPointers.push({ v, topic: withheldTopic(v.path, v.value)! });
      }
    } else if (disposition === "code-copied" || disposition === "registry-model") {
      surviving.push({ v, fillMethod: disposition, grade: grade as "OK" | "P2" });
    }
  }

  const kept = without(specFile.spec, specFile.gate, badPaths);
  if (!kept) {
    return {
      status: "skipped",
      reason: "unlandable",
      counts: { heldPaperModel, rejectedOrUngraded, gateDropped },
    };
  }

  const gone = new Set(badPaths.filter(p => p !== "gate"));
  const values: StoredTrialSpecValue[] = [];
  for (const { v, fillMethod, grade } of surviving) {
    const nextPath = movedPath(v.path, gone);
    if (!nextPath) continue;
    let sourceIndex = kept.spec.sources.findIndex(s => s.text === v.quote && s.supports?.includes(nextPath));
    if (sourceIndex < 0) sourceIndex = kept.spec.sources.findIndex(s => s.text === v.quote);
    if (sourceIndex < 0) continue;
    values.push({
      path: nextPath,
      value: v.value,
      fillMethod,
      sourceIndex,
      grade,
    });
  }

  if (values.length === 0) {
    return {
      status: "skipped",
      reason: "unlandable",
      counts: { heldPaperModel, rejectedOrUngraded, gateDropped },
    };
  }

  // Only gap sentences a patient can be shown: the rest are build notes, and the age-ceiling one was found false.
  const gaps = (specFile.gaps ?? []).filter(g => PATIENT_GAP.test(g));
  if (heldPaperModel > 0) {
    gaps.push(
      `${heldPaperModel} paper-quoted model value${heldPaperModel === 1 ? "" : "s"} held (not exported pending audit threshold).`,
    );
  }
  if (rejectedOrUngraded > 0) {
    gaps.push(
      `${rejectedOrUngraded} value${rejectedOrUngraded === 1 ? "" : "s"} excluded after audit.`,
    );
  }
  const uniqueGaps = [...new Set(gaps)];

  const codeCopied = values.filter(v => v.fillMethod === "code-copied").length;
  const registryModel = values.filter(v => v.fillMethod === "registry-model").length;

  const resolvedTrialId = kept.spec.trialId ?? trialId;
  const resolvedStudyLabel = kept.spec.studyLabel ?? resolvedTrialId;

  const passages: TrialSpecPassage[] = [];
  const passageTraces: PassageTraceEntry[] = [];
  const seenPassages = new Set<string>();
  for (const { v, topic } of withheldPointers) {
    const extracted = extractPassageForPointer(v, specFile.spec, opts.input);
    if (!extracted.ok) {
      passageTraces.push({
        trialId: resolvedTrialId,
        wave,
        topic,
        pointerPath: v.path,
        pointerValue: v.value,
        pointerQuote: v.quote,
        status: "omitted",
        omitReason: extracted.reason,
      });
      continue;
    }
    const dedup = passageDedupKey(extracted.passage);
    if (seenPassages.has(dedup)) {
      passageTraces.push({
        trialId: resolvedTrialId,
        wave,
        topic,
        pointerPath: v.path,
        pointerValue: v.value,
        pointerQuote: v.quote,
        status: "deduped",
        passage: extracted.passage,
      });
      continue;
    }
    seenPassages.add(dedup);
    passages.push(extracted.passage);
    passageTraces.push({
      trialId: resolvedTrialId,
      wave,
      topic,
      pointerPath: v.path,
      pointerValue: v.value,
      pointerQuote: v.quote,
      status: "emitted",
      passage: extracted.passage,
    });
  }

  const payload: TrialSpecPayload = {
    specId: kept.spec.specId,
    trialId: resolvedTrialId,
    ...(kept.spec.nctId ? { nctId: kept.spec.nctId } : {}),
    studyLabel: resolvedStudyLabel,
    authorityKind: kept.spec.authorityKind,
    gateStrength: kept.spec.gateStrength,
    wave,
    spec: kept.spec,
    values,
    ...(passages.length ? { passages } : {}),
    gaps: uniqueGaps,
    ...(kept.gate ? { gate: kept.gate } : {}),
    summary: {
      codeCopied,
      registryModel,
      heldPaperModel,
      rejectedOrUngraded,
      gateDropped,
    },
  };

  assertReleasablePayload(payload);

  const payloadJson = JSON.stringify(payload);
  const sha256 = sha256Hex(payloadJson);
  const row: TrialSpecRow = {
    trialId: resolvedTrialId,
    ...(kept.spec.nctId ? { nctId: kept.spec.nctId } : {}),
    studyLabel: resolvedStudyLabel,
    authorityKind: kept.spec.authorityKind,
    gateStrength: kept.spec.gateStrength,
    wave,
    codeValueCount: codeCopied,
    modelValueCount: registryModel,
    heldValueCount: heldPaperModel,
    rejectedValueCount: rejectedOrUngraded,
    hasGate: Boolean(kept.gate),
    sha256,
    payloadJson,
  };

  return { status: "releasable", row, payload, passageTraces };
}

export type WaveStats = {
  wave: string;
  trialsInspected: number;
  releasableSpecs: number;
  skippedNoSpec: number;
  skippedUnlandable: number;
  codeCopiedValues: number;
  registryModelValues: number;
  heldPaperModelValues: number;
  rejectedOrUngradedValues: number;
  gateDroppedValues: number;
  survivingGates: number;
  payloadBytes: number;
  rowBytes: number;
};

export type DryRunReport = {
  waves: WaveStats[];
  totals: Omit<WaveStats, "wave"> & {
    avgPayloadBytes: number;
    maxPayloadBytes: number;
    avgRowBytes: number;
    maxRowBytes: number;
  };
  costEstimate: {
    /** Convex Pro plan constants (matching packages/convex-mirror/convex/opsConvex.js). */
    monthlyBudgetUsd: number;
    includedStorageGb: number;
    storageUsdPerGbMonth: number;
    includedBandwidthGb: number;
    bandwidthUsdPerGb: number;
    indexOverheadFactor: number;
    currentStorageMb: number;
    currentSyncWriteMb: number;
    projectedFullCorpusTrials: number;
    projectedFullCorpusSpecs: number;
    projectedFullCorpusStorageMb: number;
    projectedFullCorpusSyncWriteMb: number;
    monthlyReadBandwidthMbAt10kViews: number;
    monthlyReadBandwidthMbAt100kViews: number;
    marginalMonthlyCostUsdAt100kViews: number;
    marginalCostShareOfBudgetPct: number;
  };
};

export const CONVEX_COST_PARAMS = {
  monthlyBudgetUsd: 100,
  includedStorageGb: 50,
  storageUsdPerGbMonth: 0.2,
  includedBandwidthGb: 50,
  bandwidthUsdPerGb: 0.2,
  indexOverheadFactor: 1.5,
  fullCorpusTrials: 7287,
} as const;

export function collectWaves(
  waveDirs: string[],
  opts: { auditRoots?: string[] } = {},
): { rows: TrialSpecRow[]; report: DryRunReport; passageTraces: PassageTraceEntry[] } {
  const byTrial = new Map<string, TrialSpecRow>();
  const tracesByTrial = new Map<string, PassageTraceEntry[]>();
  const waveStats: WaveStats[] = [];
  let maxPayloadBytes = 0;
  let maxRowBytes = 0;
  const rejectedInAnyAudit = collectRejectedAcrossAudits(opts.auditRoots ?? waveDirs);

  for (const dir of waveDirs) {
    const wave = basename(dir);
    const itemsPath = join(dir, "items.json");
    const auditPath = join(dir, "audit.json");
    const specDir = join(dir, "spec");
    if (!existsSync(itemsPath) || !existsSync(auditPath) || !existsSync(specDir)) {
      throw new Error(`Wave directory ${dir} is missing items.json, audit.json, or spec/`);
    }
    const items = JSON.parse(readFileSync(itemsPath, "utf8")) as Value[];
    const audit = JSON.parse(readFileSync(auditPath, "utf8")) as { items: GradedValue[] };
    const grades = new Map(audit.items.map(i => [valueKey(i), i.grade]));
    const byId = new Map<string, Value[]>();
    for (const v of items) {
      const list = byId.get(v.trialId);
      if (list) list.push(v);
      else byId.set(v.trialId, [v]);
    }

    const st: WaveStats = {
      wave,
      trialsInspected: 0,
      releasableSpecs: 0,
      skippedNoSpec: 0,
      skippedUnlandable: 0,
      codeCopiedValues: 0,
      registryModelValues: 0,
      heldPaperModelValues: 0,
      rejectedOrUngradedValues: 0,
      gateDroppedValues: 0,
      survivingGates: 0,
      payloadBytes: 0,
      rowBytes: 0,
    };

    const files = readdirSync(specDir).filter(f => f.endsWith(".json")).sort();
    for (const f of files) {
      const trialId = f.slice(0, -5);
      const specFile = JSON.parse(readFileSync(join(specDir, f), "utf8")) as SpecFile;
      let buildOpts: BuildRowOptions = { rejectedInAnyAudit };
      const inPath = join(dir, "in", f);
      if (specFile.spec && existsSync(inPath)) {
        const input = JSON.parse(readFileSync(inPath, "utf8")) as Input;
        const outPath = join(dir, "out", f);
        const reading: Reading = existsSync(outPath) ? (JSON.parse(readFileSync(outPath, "utf8")) as Reading) : { items: [] };
        const fresh = assemble(input, reading, specFile.spec.studyLabel ?? trialId);
        buildOpts = {
          rejectedInAnyAudit,
          currentHasSpec: Boolean(fresh.spec),
          currentHasPivotal: Boolean(fresh.pivotal),
          currentEmittedKeys: new Set(fresh.values.map(semanticValueKey)),
          input,
        };
      }
      const res = buildTrialSpecRow(trialId, wave, specFile, byId.get(trialId) ?? [], grades, buildOpts);
      st.trialsInspected++;
      if (res.status === "skipped") {
        if (res.reason === "no-spec") st.skippedNoSpec++;
        else st.skippedUnlandable++;
        st.heldPaperModelValues += res.counts.heldPaperModel;
        st.rejectedOrUngradedValues += res.counts.rejectedOrUngraded;
        st.gateDroppedValues += res.counts.gateDropped;
        continue;
      }
      const pBytes = Buffer.byteLength(res.row.payloadJson, "utf8");
      const rBytes = Buffer.byteLength(JSON.stringify(res.row), "utf8");
      if (pBytes > maxPayloadBytes) maxPayloadBytes = pBytes;
      if (rBytes > maxRowBytes) maxRowBytes = rBytes;

      st.releasableSpecs++;
      st.codeCopiedValues += res.row.codeValueCount;
      st.registryModelValues += res.row.modelValueCount;
      st.heldPaperModelValues += res.row.heldValueCount;
      st.rejectedOrUngradedValues += res.row.rejectedValueCount;
      st.gateDroppedValues += res.payload.summary.gateDropped;
      if (res.row.hasGate) st.survivingGates++;
      st.payloadBytes += pBytes;
      st.rowBytes += rBytes;
      byTrial.set(trialId, res.row);
      tracesByTrial.set(trialId, res.passageTraces);
    }
    waveStats.push(st);
  }

  const rows = [...byTrial.values()].sort((a, b) => a.trialId.localeCompare(b.trialId));
  const passageTraces = rows.flatMap(r => tracesByTrial.get(r.trialId) ?? []);
  const totals = waveStats.reduce(
    (acc, w) => ({
      trialsInspected: acc.trialsInspected + w.trialsInspected,
      releasableSpecs: acc.releasableSpecs + w.releasableSpecs,
      skippedNoSpec: acc.skippedNoSpec + w.skippedNoSpec,
      skippedUnlandable: acc.skippedUnlandable + w.skippedUnlandable,
      codeCopiedValues: acc.codeCopiedValues + w.codeCopiedValues,
      registryModelValues: acc.registryModelValues + w.registryModelValues,
      heldPaperModelValues: acc.heldPaperModelValues + w.heldPaperModelValues,
      rejectedOrUngradedValues: acc.rejectedOrUngradedValues + w.rejectedOrUngradedValues,
      gateDroppedValues: acc.gateDroppedValues + w.gateDroppedValues,
      survivingGates: acc.survivingGates + w.survivingGates,
      payloadBytes: acc.payloadBytes + w.payloadBytes,
      rowBytes: acc.rowBytes + w.rowBytes,
    }),
    {
      trialsInspected: 0,
      releasableSpecs: 0,
      skippedNoSpec: 0,
      skippedUnlandable: 0,
      codeCopiedValues: 0,
      registryModelValues: 0,
      heldPaperModelValues: 0,
      rejectedOrUngradedValues: 0,
      gateDroppedValues: 0,
      survivingGates: 0,
      payloadBytes: 0,
      rowBytes: 0,
    },
  );

  const n = totals.releasableSpecs || 1;
  const avgPayloadBytes = Math.round(totals.payloadBytes / n);
  const avgRowBytes = Math.round(totals.rowBytes / n);

  const P = CONVEX_COST_PARAMS;
  const MB = 1_000_000;
  const GB = 1_000_000_000;
  const currentStorageBytes = totals.rowBytes * P.indexOverheadFactor;
  const scale = totals.trialsInspected > 0 ? P.fullCorpusTrials / totals.trialsInspected : 0;
  const projectedFullCorpusSpecs = Math.round(totals.releasableSpecs * scale);
  const projectedFullCorpusStorageBytes = currentStorageBytes * scale;
  const projectedFullCorpusSyncWriteBytes = totals.rowBytes * scale;
  const readBytes10k = avgRowBytes * 10_000;
  const readBytes100k = avgRowBytes * 100_000;
  // Marginal cost if the project is already past its 50 GB included allowance:
  const marginalStorageUsd = (projectedFullCorpusStorageBytes / GB) * P.storageUsdPerGbMonth;
  const marginalBandwidthUsd = (readBytes100k / GB) * P.bandwidthUsdPerGb;
  const marginalMonthlyCostUsdAt100kViews = +(marginalStorageUsd + marginalBandwidthUsd).toFixed(4);

  return {
    rows,
    passageTraces,
    report: {
      waves: waveStats,
      totals: {
        ...totals,
        avgPayloadBytes,
        maxPayloadBytes,
        avgRowBytes,
        maxRowBytes,
      },
      costEstimate: {
        monthlyBudgetUsd: P.monthlyBudgetUsd,
        includedStorageGb: P.includedStorageGb,
        storageUsdPerGbMonth: P.storageUsdPerGbMonth,
        includedBandwidthGb: P.includedBandwidthGb,
        bandwidthUsdPerGb: P.bandwidthUsdPerGb,
        indexOverheadFactor: P.indexOverheadFactor,
        currentStorageMb: +(currentStorageBytes / MB).toFixed(3),
        currentSyncWriteMb: +(totals.rowBytes / MB).toFixed(3),
        projectedFullCorpusTrials: P.fullCorpusTrials,
        projectedFullCorpusSpecs,
        projectedFullCorpusStorageMb: +(projectedFullCorpusStorageBytes / MB).toFixed(3),
        projectedFullCorpusSyncWriteMb: +(projectedFullCorpusSyncWriteBytes / MB).toFixed(3),
        monthlyReadBandwidthMbAt10kViews: +(readBytes10k / MB).toFixed(2),
        monthlyReadBandwidthMbAt100kViews: +(readBytes100k / MB).toFixed(2),
        marginalMonthlyCostUsdAt100kViews,
        marginalCostShareOfBudgetPct: +((marginalMonthlyCostUsdAt100kViews / P.monthlyBudgetUsd) * 100).toFixed(3),
      },
    },
  };
}

export function discoverWaveDirs(wavesRoot: string): string[] {
  return readdirSync(wavesRoot)
    .filter(name => /^wave\d+$/.test(name))
    .sort()
    .map(name => join(wavesRoot, name))
    .filter(dir => existsSync(join(dir, "audit.json")) && existsSync(join(dir, "items.json")) && existsSync(join(dir, "spec")));
}

function parseCli(argv: string[]) {
  const waves: string[] = [];
  let wavesRoot = join(homedir(), "onco-evals", "trial-specs", "waves");
  let apply = false;
  let allowRemote = false;
  let prune = false;
  let noPrune = false;
  let configPath: string | undefined;
  let outFile: string | undefined;

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--waves") wavesRoot = resolve(argv[++i] ?? "");
    else if (a === "--wave") waves.push(resolve(argv[++i] ?? ""));
    else if (a === "--dry-run") apply = false;
    else if (a === "--apply") apply = true;
    else if (a === "--allow-remote") allowRemote = true;
    else if (a === "--prune") prune = true;
    else if (a === "--no-prune") noPrune = true;
    else if (a === "--config") configPath = argv[++i];
    else if (a === "--out") outFile = resolve(argv[++i] ?? "");
    else throw new Error(`Unknown argument: ${a}`);
  }
  return { wavesRoot, waves, apply, allowRemote, prune, noPrune, configPath, outFile };
}

function chunkByBytes<T>(items: T[], maxBytes: number, maxItems: number): T[][] {
  const chunks: T[][] = [];
  let current: T[] = [];
  let bytes = 0;
  for (const item of items) {
    const size = Buffer.byteLength(JSON.stringify(item), "utf8");
    if (current.length > 0 && (current.length >= maxItems || bytes + size > maxBytes)) {
      chunks.push(current);
      current = [];
      bytes = 0;
    }
    current.push(item);
    bytes += size;
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

export function validateCliOptions(opts: { waves: string[]; prune: boolean; noPrune?: boolean }): { shouldPrune: boolean } {
  if (opts.prune && opts.waves.length > 0) {
    throw new Error("Refusing --prune with a --wave subset; run a full --waves export to prune stale or unlandable rows.");
  }
  // Full syncs prune stale / newly-unlandable rows by default; --wave subsets never prune.
  return { shouldPrune: opts.waves.length === 0 && !opts.noPrune };
}

async function applyRows(rows: TrialSpecRow[], opts: { configPath?: string; allowRemote: boolean; prune: boolean }) {
  const cfg = loadConfig(opts.configPath);
  const rpc = createRpcClient(cfg.site, cfg.token, "/mirror", { allowRemote: opts.allowRemote });

  const existing = new Map<string, string>();
  let cursor: string | undefined;
  for (;;) {
    const page = await rpc<{ rows: { trialId: string; sha256: string }[]; isDone: boolean; continueCursor?: string }>(
      "explorerTrialSpecHashes",
      cursor ? { cursor, numItems: 200 } : { numItems: 200 },
    );
    for (const r of page.rows) existing.set(r.trialId, r.sha256);
    if (page.isDone || !page.continueCursor) break;
    cursor = page.continueCursor;
  }

  const toUpsert = rows.filter(r => existing.get(r.trialId) !== r.sha256);
  const chunks = chunkByBytes(toUpsert, 200_000, 40);
  let inserted = 0;
  let updated = 0;
  let unchanged = rows.length - toUpsert.length;
  for (const entries of chunks) {
    const res = await rpc<{ inserted: number; updated: number; unchanged: number }>("explorerUpsertTrialSpecs", { entries });
    inserted += res.inserted;
    updated += res.updated;
    unchanged += res.unchanged;
  }

  let deleted = 0;
  if (opts.prune) {
    const wanted = new Set(rows.map(r => r.trialId));
    const stale = [...existing.keys()].filter(id => !wanted.has(id));
    for (let i = 0; i < stale.length; i += 200) {
      const res = await rpc<{ deleted: number }>("explorerPruneTrialSpecs", { trialIds: stale.slice(i, i + 200) });
      deleted += res.deleted;
    }
  }

  return { target: cfg.site, existing: existing.size, inserted, updated, unchanged, deleted };
}

async function main() {
  const opts = parseCli(process.argv.slice(2));
  const { shouldPrune } = validateCliOptions(opts);
  const waveDirs = opts.waves.length > 0 ? opts.waves : discoverWaveDirs(opts.wavesRoot);
  if (waveDirs.length === 0) throw new Error(`No completed wave directories found under ${opts.wavesRoot}`);

  const auditRoots = opts.waves.length > 0 ? [...opts.waves, opts.wavesRoot] : [opts.wavesRoot];
  const { rows, report } = collectWaves(waveDirs, { auditRoots });
  if (opts.outFile) writeFileSync(opts.outFile, JSON.stringify(report, null, 2) + "\n");

  if (!opts.apply) {
    console.log(JSON.stringify({ mode: "dry-run", ...report }, null, 2));
    return;
  }
  const applied = await applyRows(rows, { configPath: opts.configPath, allowRemote: opts.allowRemote, prune: shouldPrune });
  console.log(JSON.stringify({ mode: "apply", ...report, applied }, null, 2));
}

if (process.argv[1]?.endsWith("export.ts")) {
  main().catch(err => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
