/**
 * Idempotent Bun sync CLI for Phase 2 Tier 1 reasoning/clinical datasets into hosted Convex:
 *   1. `paperResultReviews` — all PMID review JSON files in `src/data/paper-result-reviews/*.json`
 *   2. `enrolmentEnvelopes` — all enrolment envelopes across waves 15, 16, 23-26, pool-closure,
 *      flagship protocols, prior-therapy exclusions, cohort-pilot, and ALL subtype exclusions
 *   3. `regulatoryRecords`  — all structured `REGULATORY_RECORDS` in `src/data/reasoning/regulatory.ts`
 *   4. `siteContent`        — strictly scoped to categories `decision-tool`, `compiled-tool`,
 *      and `paper-inconsistencies` ONLY (never touches or prunes any other category).
 *
 * Usage:
 *   bun run packages/convex-mirror/src/site-sync-reasoning.ts --dry-run
 *   bun run packages/convex-mirror/src/site-sync-reasoning.ts --config FILE --allow-remote --status
 *   bun run packages/convex-mirror/src/site-sync-reasoning.ts --config FILE --allow-remote --workers 4
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  REPO_ROOT,
  byteBatches,
  createRpcClient,
  loadConfig,
  mapPool,
  sha256Hex,
  type RpcClient,
} from "./client";

export const MAX_PAYLOAD_BYTES = 750_000;
export const DEFAULT_BATCH_ITEMS = 150;
export const DEFAULT_BATCH_BYTES = 600_000;
export const DEFAULT_PRUNE_BATCH = 200;
export const DEFAULT_WORKERS = 4;

export const OWNED_SITE_CONTENT_CATEGORIES = [
  "decision-tool",
  "compiled-tool",
  "paper-inconsistencies",
] as const;

export type OwnedSiteContentCategory = (typeof OWNED_SITE_CONTENT_CATEGORIES)[number];

export type DatasetName =
  | "paperResultReviews"
  | "enrolmentEnvelopes"
  | "regulatoryRecords"
  | "siteContent";

export const ALL_DATASETS: readonly DatasetName[] = [
  "paperResultReviews",
  "enrolmentEnvelopes",
  "regulatoryRecords",
  "siteContent",
];

export type PaperResultReviewRow = {
  pmid: string;
  decisionCount: number;
  sha256: string;
  payloadJson: string;
};

export type EnrolmentEnvelopeRow = {
  key: string;
  wave: string;
  trial?: string;
  sha256: string;
  payloadJson: string;
};

export type RegulatoryRecordRow = {
  recordId: string;
  agency?: string;
  drug?: string;
  cancer?: string;
  sha256: string;
  payloadJson: string;
};

export type SiteContentRow = {
  slug: string;
  category: OwnedSiteContentCategory;
  itemCount: number;
  sha256: string;
  payloadJson: string;
};

export type ReasoningDatasetBundle = {
  paperResultReviews: PaperResultReviewRow[];
  enrolmentEnvelopes: EnrolmentEnvelopeRow[];
  regulatoryRecords: RegulatoryRecordRow[];
  siteContent: SiteContentRow[];
  meta: {
    totalReviewDecisions: number;
    envelopeCountsByWave: Record<string, number>;
    siteContentCountsByCategory: Record<OwnedSiteContentCategory, number>;
  };
};

export type ScopedSyncSummary = {
  table: DatasetName;
  scope: string;
  localCount: number;
  remoteBefore: number;
  inserted: number;
  updated: number;
  unchanged: number;
  pruned: number;
  remoteAfter: number;
  maxPayloadBytes: number;
  batches: number;
};

const OWNED_CATEGORY_SET = new Set<string>(OWNED_SITE_CONTENT_CATEGORIES);

export function assertOwnedSiteContentCategory(category: string | undefined): asserts category is OwnedSiteContentCategory {
  if (!category || !OWNED_CATEGORY_SET.has(category)) {
    throw new Error(
      `Refusing unscoped or non-owned siteContent category ${JSON.stringify(category)}; allowed: ${OWNED_SITE_CONTENT_CATEGORIES.join(", ")}`,
    );
  }
}

export function assertPayloadWithinLimit(label: string, payloadJson: string, maxBytes = MAX_PAYLOAD_BYTES): number {
  const bytes = Buffer.byteLength(payloadJson, "utf8");
  if (bytes >= maxBytes) {
    throw new Error(`Payload for ${label} exceeds limit: ${bytes} bytes >= ${maxBytes} bytes`);
  }
  return bytes;
}

export function assertUniqueKeys<T>(rows: readonly T[], keyOf: (row: T) => string, label: string): void {
  const seen = new Set<string>();
  for (const row of rows) {
    const key = keyOf(row);
    if (!key) throw new Error(`Empty key in ${label}`);
    if (seen.has(key)) throw new Error(`Duplicate key in ${label}: ${key}`);
    seen.add(key);
  }
}

export function countReviewDecisions(doc: Record<string, unknown>): number {
  const groups = doc.groups && typeof doc.groups === "object" && !Array.isArray(doc.groups)
    ? Object.keys(doc.groups as Record<string, unknown>).length
    : 0;
  const endpoints = doc.endpoints && typeof doc.endpoints === "object" && !Array.isArray(doc.endpoints)
    ? Object.keys(doc.endpoints as Record<string, unknown>).length
    : 0;
  return groups + endpoints;
}

/**
 * Recursively converts a JS value (such as a `CompileConfig` containing `derive` functions)
 * into deterministic plain JSON-safe data without silently dropping function definitions.
 */
export function sanitizeForJson(value: unknown): unknown {
  if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  if (typeof value === "function") {
    return { __fnSource: value.toString() };
  }
  if (Array.isArray(value)) {
    return value.map(item => sanitizeForJson(item));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      out[k] = sanitizeForJson(v);
    }
    return out;
  }
  return String(value);
}

// ---------- Dataset Builders ----------

export function buildPaperResultReviewRows(
  reviewsDir = resolve(REPO_ROOT, "src/data/paper-result-reviews"),
): { rows: PaperResultReviewRow[]; totalDecisions: number } {
  const files = readdirSync(reviewsDir)
    .filter(name => name.endsWith(".json"))
    .sort();

  const rows: PaperResultReviewRow[] = [];
  let totalDecisions = 0;

  for (const file of files) {
    const stem = file.slice(0, -".json".length);
    const fullPath = join(reviewsDir, file);
    const raw = readFileSync(fullPath, "utf8");
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const pmid = typeof parsed.pmid === "string" && parsed.pmid ? parsed.pmid : stem;
    if (pmid !== stem) {
      throw new Error(`PMID mismatch in ${file}: filename=${stem}, payload.pmid=${pmid}`);
    }
    const decisionCount = countReviewDecisions(parsed);
    totalDecisions += decisionCount;
    const payloadJson = JSON.stringify(parsed);
    assertPayloadWithinLimit(`paperResultReviews:${pmid}`, payloadJson);
    const sha256 = sha256Hex(JSON.stringify({ pmid, decisionCount, payloadJson }));
    rows.push({ pmid, decisionCount, sha256, payloadJson });
  }

  assertUniqueKeys(rows, r => r.pmid, "paperResultReviews");
  return { rows, totalDecisions };
}

type CohortLike = { id: string; trial?: string };
type ClaimLike = { id: string; situation?: { cancer?: string }; intervention?: unknown[] };

function makeEnvelopeRow(
  key: string,
  wave: string,
  trial: string | undefined,
  payload: unknown,
): EnrolmentEnvelopeRow {
  const cleanTrial = trial && trial.trim() ? trial.trim() : undefined;
  const payloadJson = JSON.stringify(payload);
  assertPayloadWithinLimit(`enrolmentEnvelopes:${key}`, payloadJson);
  const sha256 = sha256Hex(JSON.stringify({ key, wave, trial: cleanTrial ?? null, payloadJson }));
  return {
    key,
    wave,
    ...(cleanTrial !== undefined && { trial: cleanTrial }),
    sha256,
    payloadJson,
  };
}

function keyForEnvelope(wave: string, trial: string | undefined, cohortId: string): string {
  return trial ? `${wave}/${trial}/${cohortId}` : `${wave}/${cohortId}`;
}

export async function buildEnrolmentEnvelopeRows(
  cohortToTrialInput?: ReadonlyMap<string, string>,
): Promise<{ rows: EnrolmentEnvelopeRow[]; countsByWave: Record<string, number> }> {
  let cohortToTrial = cohortToTrialInput;
  if (!cohortToTrial) {
    const { argumentData } = await import("../../../src/data/reasoning/index");
    cohortToTrial = new Map(
      (argumentData.cohorts as CohortLike[])
        .filter(c => typeof c.trial === "string" && c.trial.length > 0)
        .map(c => [c.id, c.trial as string]),
    );
  }

  const [
    w15Mod,
    w16Mod,
    flagshipMod,
    poolMod,
    w23bgMod,
    w23giMod,
    w23guMod,
    w23hlMod,
    w23mcMod,
    w23thMod,
    w24crMod,
    w24giMod,
    w24guMod,
    w24hmMod,
    w24tbMod,
    w25Mod,
    w26Mod,
    pilotMod,
    allSubtypesMod,
  ] = await Promise.all([
    import("../../../src/data/reasoning/enrolment-envelopes-wave15"),
    import("../../../src/data/reasoning/enrolment-envelopes-wave16"),
    import("../../../src/data/reasoning/enrolment-envelopes-flagship-2026-12"),
    import("../../../src/data/reasoning/enrolment-envelopes-pool-closure-2026-12"),
    import("../../../src/data/reasoning/envelopes-wave23-breast-gynae"),
    import("../../../src/data/reasoning/envelopes-wave23-gi"),
    import("../../../src/data/reasoning/envelopes-wave23-gu-melanoma-hnscc"),
    import("../../../src/data/reasoning/envelopes-wave23-heme-lymphoid"),
    import("../../../src/data/reasoning/envelopes-wave23-myeloid-cns-sarcoma"),
    import("../../../src/data/reasoning/envelopes-wave23-thoracic"),
    import("../../../src/data/reasoning/envelopes-wave24-cns-sarcoma-rare"),
    import("../../../src/data/reasoning/envelopes-wave24-gi"),
    import("../../../src/data/reasoning/envelopes-wave24-gu-mel-hnscc"),
    import("../../../src/data/reasoning/envelopes-wave24-heme"),
    import("../../../src/data/reasoning/envelopes-wave24-thoracic-breast-gynae"),
    import("../../../src/data/reasoning/envelopes-wave25-closure-2026-12"),
    import("../../../src/data/reasoning/envelopes-wave26-closure-2026-12"),
    import("../../../src/data/reasoning/cohort-pilot"),
    import("../../../src/data/reasoning/all-treatment/subtype-exclusions"),
  ]);

  const rows: EnrolmentEnvelopeRow[] = [];

  // 1. Wave 15 standalone envelopes
  for (const env of w15Mod.enrolmentEnvelopesWave15) {
    const trial = cohortToTrial.get(env.cohortId);
    rows.push(
      makeEnvelopeRow(keyForEnvelope("wave15", trial, env.cohortId), "wave15", trial, {
        kind: "wave15-envelope",
        sourceFile: "src/data/reasoning/enrolment-envelopes-wave15.ts",
        ...env,
      }),
    );
  }

  // 2. Wave 16 + Waves 23..26 + poolEnvelopes (authoritative list from enrolmentEnvelopesWave16,
  //    which already applies supplementNoa08; tagged with exact originating wave & sourceFile)
  const originByCohortId = new Map<string, { wave: string; sourceFile: string }>();
  const registerOrigin = (items: ReadonlyArray<{ cohortId: string }>, wave: string, sourceFile: string) => {
    for (const item of items) originByCohortId.set(item.cohortId, { wave, sourceFile });
  };
  registerOrigin(w23bgMod.envelopesWave23BreastGynae, "wave23", "src/data/reasoning/envelopes-wave23-breast-gynae.ts");
  registerOrigin(w23giMod.envelopesWave23Gi, "wave23", "src/data/reasoning/envelopes-wave23-gi.ts");
  registerOrigin(w23guMod.envelopesWave23GuMelanomaHnscc, "wave23", "src/data/reasoning/envelopes-wave23-gu-melanoma-hnscc.ts");
  registerOrigin(w23hlMod.envelopesWave23HemeLymphoid, "wave23", "src/data/reasoning/envelopes-wave23-heme-lymphoid.ts");
  registerOrigin(w23mcMod.envelopesWave23MyeloidCnsSarcoma, "wave23", "src/data/reasoning/envelopes-wave23-myeloid-cns-sarcoma.ts");
  registerOrigin(w23thMod.envelopesWave23Thoracic, "wave23", "src/data/reasoning/envelopes-wave23-thoracic.ts");
  registerOrigin(w24crMod.envelopesWave24CnsSarcomaRare, "wave24", "src/data/reasoning/envelopes-wave24-cns-sarcoma-rare.ts");
  registerOrigin(w24giMod.envelopesWave24Gi, "wave24", "src/data/reasoning/envelopes-wave24-gi.ts");
  registerOrigin(w24guMod.envelopesWave24GuMelHnscc, "wave24", "src/data/reasoning/envelopes-wave24-gu-mel-hnscc.ts");
  registerOrigin(w24hmMod.envelopesWave24Heme, "wave24", "src/data/reasoning/envelopes-wave24-heme.ts");
  registerOrigin(w24tbMod.envelopesWave24ThoracicBreastGynae, "wave24", "src/data/reasoning/envelopes-wave24-thoracic-breast-gynae.ts");
  registerOrigin(poolMod.poolEnvelopes, "pool-closure-2026-12", "src/data/reasoning/enrolment-envelopes-pool-closure-2026-12.ts");
  registerOrigin(w25Mod.envelopesWave25Closure, "wave25", "src/data/reasoning/envelopes-wave25-closure-2026-12.ts");
  registerOrigin(w26Mod.envelopesWave26Closure, "wave26", "src/data/reasoning/envelopes-wave26-closure-2026-12.ts");

  for (const env of w16Mod.enrolmentEnvelopesWave16) {
    const origin = originByCohortId.get(env.cohortId) ?? {
      wave: "wave16",
      sourceFile: "src/data/reasoning/enrolment-envelopes-wave16.ts",
    };
    const trial = cohortToTrial.get(env.cohortId);
    rows.push(
      makeEnvelopeRow(keyForEnvelope(origin.wave, trial, env.cohortId), origin.wave, trial, {
        kind: "wave16-envelope",
        sourceFile: origin.sourceFile,
        ...env,
      }),
    );
  }

  // 3. Prior therapy exclusions (Wave 23 / 26A)
  for (const ex of w23bgMod.priorTherapyExclusionsWave23) {
    const trial = cohortToTrial.get(ex.cohortId);
    const wave = "wave23-prior-therapy-exclusions";
    rows.push(
      makeEnvelopeRow(keyForEnvelope(wave, trial, ex.cohortId), wave, trial, {
        kind: "prior-therapy-exclusion",
        sourceFile: "src/data/reasoning/envelopes-wave23-breast-gynae.ts",
        ...ex,
      }),
    );
  }

  // 4. Direct cohort protocols & flagship protocols (expanded per cohort)
  const flagshipSet = new Set(
    flagshipMod.flagshipProtocols.flatMap(p => p.cohorts.map(c => `${p.trial}:${c}`)),
  );
  for (const proto of poolMod.cohortProtocols) {
    for (const cohortId of proto.cohorts) {
      const isFlagship = flagshipSet.has(`${proto.trial}:${cohortId}`);
      const wave = isFlagship ? "flagship-2026-12" : "cohort-protocols";
      const sourceFile = isFlagship
        ? "src/data/reasoning/enrolment-envelopes-flagship-2026-12.ts"
        : "src/data/reasoning/enrolment-envelopes-pool-closure-2026-12.ts";
      rows.push(
        makeEnvelopeRow(keyForEnvelope(wave, proto.trial, cohortId), wave, proto.trial, {
          kind: "cohort-protocol",
          sourceFile,
          trial: proto.trial,
          cohortId,
          cohorts: proto.cohorts,
          envelope: proto.envelope,
        }),
      );
    }
  }

  // 5. Cohort pilot publications (`src/data/reasoning/cohort-pilot.ts`)
  for (const pub of pilotMod.pilotPublications) {
    const firstCohort = pub.analyses[0]?.cohort;
    const trial = firstCohort ? cohortToTrial.get(firstCohort) : undefined;
    const wave = "cohort-pilot";
    rows.push(
      makeEnvelopeRow(`${wave}/${pub.pmid}`, wave, trial, {
        kind: "cohort-pilot-publication",
        sourceFile: "src/data/reasoning/cohort-pilot.ts",
        ...(pub.pmid === "34914339" ? { source: pilotMod.rxSource } : {}),
        ...pub,
      }),
    );
  }

  // 6. ALL subtype exclusion rules (`src/data/reasoning/all-treatment/subtype-exclusions.ts`)
  //    Verified dynamically against the exported `excludesAllSubtype` predicate.
  const allSubtypeRules = [
    {
      subtype: "all-infant",
      requiresAny: { allAge: ["under-1"] },
    },
    {
      subtype: "all-paediatric-standard-risk",
      requiresAny: { allAge: ["1-to-2", "3-to-17"], allLineage: ["b-cell"] },
      note: "NCI standard risk is age 1-9. The model groups ages 3-17 together.",
    },
    {
      subtype: "all-paediatric-ph-positive",
      requiresAny: { allAge: ["under-1", "1-to-2", "3-to-17"], allPhStatus: ["ph-positive"] },
    },
  ] as const;

  // Sanity-verify the rule table against the live function so any future drift fails fast.
  if (
    allSubtypesMod.excludesAllSubtype({ cancer: "all-leukemia", allAge: "under-1" }, "all-infant") !== false ||
    allSubtypesMod.excludesAllSubtype({ cancer: "all-leukemia", allAge: "18-or-older" }, "all-infant") !== true ||
    allSubtypesMod.excludesAllSubtype(
      { cancer: "all-leukemia", allAge: "3-to-17", allLineage: "t-cell" },
      "all-paediatric-standard-risk",
    ) !== true ||
    allSubtypesMod.excludesAllSubtype(
      { cancer: "all-leukemia", allAge: "3-to-17", allPhStatus: "ph-negative" },
      "all-paediatric-ph-positive",
    ) !== true
  ) {
    throw new Error("all-treatment/subtype-exclusions.ts behavior diverged from rule summary");
  }

  rows.push(
    makeEnvelopeRow("all-subtype-exclusions/all-leukemia", "all-subtype-exclusions", undefined, {
      kind: "all-subtype-exclusions",
      sourceFile: "src/data/reasoning/all-treatment/subtype-exclusions.ts",
      cancer: "all-leukemia",
      rules: allSubtypeRules,
    }),
  );

  rows.sort((a, b) => a.key.localeCompare(b.key));
  assertUniqueKeys(rows, r => r.key, "enrolmentEnvelopes");

  const countsByWave: Record<string, number> = {};
  for (const row of rows) {
    countsByWave[row.wave] = (countsByWave[row.wave] ?? 0) + 1;
  }
  return { rows, countsByWave };
}

export async function buildRegulatoryRecordRows(
  claimsInput?: ReadonlyArray<ClaimLike>,
): Promise<RegulatoryRecordRow[]> {
  const [{ REGULATORY_RECORDS }, claims] = await Promise.all([
    import("../../../src/data/reasoning/regulatory"),
    claimsInput
      ? Promise.resolve(claimsInput)
      : import("../../../src/data/reasoning/index").then(m => m.argumentData.claims as ClaimLike[]),
  ]);

  const claimById = new Map<string, ClaimLike>();
  for (const c of claims) claimById.set(c.id, c);

  const rows: RegulatoryRecordRow[] = [];
  for (const record of REGULATORY_RECORDS) {
    const cancers = new Set<string>();
    const drugs = new Set<string>();
    for (const cid of record.affectedClaims) {
      const claim = claimById.get(cid);
      if (!claim) continue;
      if (claim.situation?.cancer) cancers.add(claim.situation.cancer);
      if (Array.isArray(claim.intervention)) {
        for (const item of claim.intervention) {
          if (typeof item === "string" && item.trim()) drugs.add(item.trim());
        }
      }
    }
    const sortedCancers = [...cancers].sort();
    const sortedDrugs = [...drugs].sort();
    const agency = record.authority;
    const cancer = sortedCancers[0];
    const drug = sortedDrugs[0];

    const payloadJson = JSON.stringify({
      ...record,
      derivedCancers: sortedCancers,
      derivedDrugs: sortedDrugs,
    });
    assertPayloadWithinLimit(`regulatoryRecords:${record.id}`, payloadJson);
    const sha256 = sha256Hex(
      JSON.stringify({
        recordId: record.id,
        agency: agency ?? null,
        drug: drug ?? null,
        cancer: cancer ?? null,
        payloadJson,
      }),
    );

    rows.push({
      recordId: record.id,
      ...(agency !== undefined && { agency }),
      ...(drug !== undefined && { drug }),
      ...(cancer !== undefined && { cancer }),
      sha256,
      payloadJson,
    });
  }

  rows.sort((a, b) => a.recordId.localeCompare(b.recordId));
  assertUniqueKeys(rows, r => r.recordId, "regulatoryRecords");
  return rows;
}

export async function buildSiteContentRows(): Promise<{
  rows: SiteContentRow[];
  countsByCategory: Record<OwnedSiteContentCategory, number>;
}> {
  const [decisionToolsMod, compiledConfigsMod, compiledLibMod, inconsistenciesMod] = await Promise.all([
    import("../../../src/lib/decision-tools"),
    import("../../../src/data/compiled-tools/index"),
    import("../../../src/lib/compiled-decision-tools"),
    import("../../../src/data/paper-result-printed-inconsistencies"),
  ]);

  const rows: SiteContentRow[] = [];

  // 1. Hand-written decision aids in `src/data/decision-tools/`
  for (const tool of decisionToolsMod.HAND_WRITTEN_DECISION_TOOLS) {
    const client = decisionToolsMod.clientTool(tool);
    const slug = `decision-tool/${tool.id}`;
    const category: OwnedSiteContentCategory = "decision-tool";
    const itemCount = client.cards.length;
    const payloadJson = JSON.stringify(client);
    assertPayloadWithinLimit(`siteContent:${slug}`, payloadJson);
    const sha256 = sha256Hex(JSON.stringify({ slug, category, itemCount, payloadJson }));
    rows.push({ slug, category, itemCount, sha256, payloadJson });
  }

  // 2. Compiled tool configs in `src/data/compiled-tools/`
  const compiledByModelId = new Map<string, (typeof decisionToolsMod.COMPILED_DECISION_TOOLS)[number]>();
  for (let i = 0; i < compiledLibMod.COMPILED_MODEL_IDS.length; i++) {
    compiledByModelId.set(compiledLibMod.COMPILED_MODEL_IDS[i], decisionToolsMod.COMPILED_DECISION_TOOLS[i]);
  }

  for (const [modelId, config] of Object.entries(compiledConfigsMod.COMPILED_TOOL_CONFIGS)) {
    const compiledTool = compiledByModelId.get(modelId);
    const compiledClient = compiledTool ? decisionToolsMod.clientTool(compiledTool) : null;
    const slug = `compiled-tool/${modelId}`;
    const category: OwnedSiteContentCategory = "compiled-tool";
    const itemCount = compiledClient ? compiledClient.cards.length : config.questions.length;
    const payloadJson = JSON.stringify({
      modelId,
      toolId: config.toolId ?? modelId,
      config: sanitizeForJson(config),
      compiledTool: compiledClient,
    });
    assertPayloadWithinLimit(`siteContent:${slug}`, payloadJson);
    const sha256 = sha256Hex(JSON.stringify({ slug, category, itemCount, payloadJson }));
    rows.push({ slug, category, itemCount, sha256, payloadJson });
  }

  // 3. Paper result printed inconsistencies
  {
    const items = inconsistenciesMod.printedIntervalInconsistencies;
    const slug = "paper-inconsistencies";
    const category: OwnedSiteContentCategory = "paper-inconsistencies";
    const itemCount = items.length;
    const payloadJson = JSON.stringify({
      sourceFile: "src/data/paper-result-printed-inconsistencies.ts",
      items,
    });
    assertPayloadWithinLimit(`siteContent:${slug}`, payloadJson);
    const sha256 = sha256Hex(JSON.stringify({ slug, category, itemCount, payloadJson }));
    rows.push({ slug, category, itemCount, sha256, payloadJson });
  }

  rows.sort((a, b) => a.slug.localeCompare(b.slug));
  assertUniqueKeys(rows, r => r.slug, "siteContent");

  const countsByCategory: Record<OwnedSiteContentCategory, number> = {
    "decision-tool": 0,
    "compiled-tool": 0,
    "paper-inconsistencies": 0,
  };
  for (const row of rows) {
    assertOwnedSiteContentCategory(row.category);
    countsByCategory[row.category]++;
  }
  return { rows, countsByCategory };
}

export async function buildAllReasoningDatasets(): Promise<ReasoningDatasetBundle> {
  // Load argumentData once so both envelopes and regulatory records share the parsed cohorts/claims.
  const { argumentData } = await import("../../../src/data/reasoning/index");
  const cohortToTrial = new Map(
    (argumentData.cohorts as CohortLike[])
      .filter(c => typeof c.trial === "string" && c.trial.length > 0)
      .map(c => [c.id, c.trial as string]),
  );

  const reviews = buildPaperResultReviewRows();
  const envelopes = await buildEnrolmentEnvelopeRows(cohortToTrial);
  const regulatory = await buildRegulatoryRecordRows(argumentData.claims as ClaimLike[]);
  const siteContent = await buildSiteContentRows();

  return {
    paperResultReviews: reviews.rows,
    enrolmentEnvelopes: envelopes.rows,
    regulatoryRecords: regulatory,
    siteContent: siteContent.rows,
    meta: {
      totalReviewDecisions: reviews.totalDecisions,
      envelopeCountsByWave: envelopes.countsByWave,
      siteContentCountsByCategory: siteContent.countsByCategory,
    },
  };
}

// ---------- Scoped Sync Engine ----------

export async function fetchSiteHashes(
  rpc: RpcClient,
  table: DatasetName,
  filter: { category?: OwnedSiteContentCategory; wave?: string } = {},
): Promise<Map<string, string>> {
  if (table === "siteContent") {
    assertOwnedSiteContentCategory(filter.category);
  }
  const hashes = new Map<string, string>();
  let cursor: string | null = null;
  while (true) {
    const args: Record<string, unknown> = { table, cursor, numItems: 500 };
    if (filter.category !== undefined) args.category = filter.category;
    if (filter.wave !== undefined) args.wave = filter.wave;
    const page = await rpc<{
      rows: Array<{ key: string; sha256: string }>;
      isDone: boolean;
      continueCursor: string;
    }>("siteHashes", args);
    for (const row of page.rows) hashes.set(row.key, row.sha256);
    if (page.isDone) break;
    cursor = page.continueCursor;
  }
  return hashes;
}

export function diffRows<T>(
  rows: readonly T[],
  keyOf: (row: T) => string,
  shaOf: (row: T) => string,
  remote: ReadonlyMap<string, string>,
): { toInsert: T[]; toUpdate: T[]; unchanged: number; toPrune: string[] } {
  const localKeys = new Set<string>();
  const toInsert: T[] = [];
  const toUpdate: T[] = [];
  let unchanged = 0;

  for (const row of rows) {
    const key = keyOf(row);
    localKeys.add(key);
    const prevSha = remote.get(key);
    if (prevSha === undefined) {
      toInsert.push(row);
    } else if (prevSha !== shaOf(row)) {
      toUpdate.push(row);
    } else {
      unchanged++;
    }
  }

  const toPrune: string[] = [];
  for (const key of remote.keys()) {
    if (!localKeys.has(key)) toPrune.push(key);
  }
  toPrune.sort();
  return { toInsert, toUpdate, unchanged, toPrune };
}

export function maxPayloadBytesOf(rows: readonly { payloadJson: string }[]): number {
  let max = 0;
  for (const row of rows) {
    const bytes = Buffer.byteLength(row.payloadJson, "utf8");
    if (bytes > max) max = bytes;
  }
  return max;
}

export async function syncScopedTable<T extends { payloadJson: string; sha256: string }>(
  rpc: RpcClient,
  opts: {
    table: DatasetName;
    category?: OwnedSiteContentCategory;
    rows: readonly T[];
    keyOf: (row: T) => string;
    workers: number;
    dryRun?: boolean;
    statusOnly?: boolean;
  },
): Promise<ScopedSyncSummary> {
  const { table, category, rows, keyOf, workers, dryRun, statusOnly } = opts;
  if (table === "siteContent") {
    assertOwnedSiteContentCategory(category);
  }
  const scope = category ? `${table}:${category}` : table;
  assertUniqueKeys(rows, keyOf, scope);
  const maxBytes = maxPayloadBytesOf(rows);
  if (maxBytes >= MAX_PAYLOAD_BYTES) {
    throw new Error(`Max payload size for ${scope} (${maxBytes} bytes) >= ${MAX_PAYLOAD_BYTES}`);
  }

  const remote = await fetchSiteHashes(rpc, table, category ? { category } : {});
  const diff = diffRows(rows, keyOf, r => r.sha256, remote);
  const toUpsert = [...diff.toInsert, ...diff.toUpdate];
  const batches = byteBatches(toUpsert, DEFAULT_BATCH_ITEMS, DEFAULT_BATCH_BYTES);

  if (dryRun || statusOnly) {
    return {
      table,
      scope,
      localCount: rows.length,
      remoteBefore: remote.size,
      inserted: diff.toInsert.length,
      updated: diff.toUpdate.length,
      unchanged: diff.unchanged,
      pruned: diff.toPrune.length,
      remoteAfter: statusOnly ? remote.size : rows.length,
      maxPayloadBytes: maxBytes,
      batches: batches.length,
    };
  }

  let inserted = 0;
  let updated = 0;
  let unchanged = diff.unchanged;

  if (batches.length > 0) {
    const results = await mapPool(batches, workers, batch =>
      rpc<{ inserted: number; updated: number; unchanged: number }>("siteUpsertBatch", {
        table,
        rows: batch,
      }),
    );
    for (const res of results) {
      inserted += res.inserted;
      updated += res.updated;
      unchanged += res.unchanged;
    }
  }

  let pruned = 0;
  if (diff.toPrune.length > 0) {
    const pruneChunks: string[][] = [];
    for (let i = 0; i < diff.toPrune.length; i += DEFAULT_PRUNE_BATCH) {
      pruneChunks.push(diff.toPrune.slice(i, i + DEFAULT_PRUNE_BATCH));
    }
    const pruneResults = await mapPool(pruneChunks, workers, keys =>
      rpc<{ deleted: number }>("sitePrune", { table, keys }),
    );
    for (const res of pruneResults) pruned += res.deleted;
  }

  return {
    table,
    scope,
    localCount: rows.length,
    remoteBefore: remote.size,
    inserted,
    updated,
    unchanged,
    pruned,
    remoteAfter: remote.size + inserted - pruned,
    maxPayloadBytes: maxBytes,
    batches: batches.length,
  };
}

export async function syncReasoningDatasets(
  rpc: RpcClient,
  bundle: ReasoningDatasetBundle,
  opts: {
    datasets?: readonly DatasetName[];
    workers?: number;
    dryRun?: boolean;
    statusOnly?: boolean;
  } = {},
): Promise<ScopedSyncSummary[]> {
  const selected = new Set<DatasetName>(opts.datasets ?? ALL_DATASETS);
  const workers = opts.workers ?? DEFAULT_WORKERS;
  const summaries: ScopedSyncSummary[] = [];

  if (selected.has("paperResultReviews")) {
    summaries.push(
      await syncScopedTable(rpc, {
        table: "paperResultReviews",
        rows: bundle.paperResultReviews,
        keyOf: r => r.pmid,
        workers,
        dryRun: opts.dryRun,
        statusOnly: opts.statusOnly,
      }),
    );
  }

  if (selected.has("enrolmentEnvelopes")) {
    summaries.push(
      await syncScopedTable(rpc, {
        table: "enrolmentEnvelopes",
        rows: bundle.enrolmentEnvelopes,
        keyOf: r => r.key,
        workers,
        dryRun: opts.dryRun,
        statusOnly: opts.statusOnly,
      }),
    );
  }

  if (selected.has("regulatoryRecords")) {
    summaries.push(
      await syncScopedTable(rpc, {
        table: "regulatoryRecords",
        rows: bundle.regulatoryRecords,
        keyOf: r => r.recordId,
        workers,
        dryRun: opts.dryRun,
        statusOnly: opts.statusOnly,
      }),
    );
  }

  if (selected.has("siteContent")) {
    // STRICT DISJOINTNESS: ALWAYS sync each owned category separately with `category` passed to `siteHashes`.
    for (const category of OWNED_SITE_CONTENT_CATEGORIES) {
      const scopedRows = bundle.siteContent.filter(r => r.category === category);
      summaries.push(
        await syncScopedTable(rpc, {
          table: "siteContent",
          category,
          rows: scopedRows,
          keyOf: r => r.slug,
          workers,
          dryRun: opts.dryRun,
          statusOnly: opts.statusOnly,
        }),
      );
    }
  }

  return summaries;
}

// ---------- CLI ----------

export type CliOptions = {
  config?: string;
  allowRemote: boolean;
  dryRun: boolean;
  status: boolean;
  workers: number;
  datasets: DatasetName[];
  json: boolean;
};

export function parseCliArgs(argv: string[]): CliOptions {
  const { values } = parseArgs({
    args: argv,
    options: {
      config: { type: "string" },
      "allow-remote": { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      status: { type: "boolean", default: false },
      workers: { type: "string" },
      only: { type: "string" },
      json: { type: "boolean", default: false },
    },
    strict: true,
    allowPositionals: false,
  });

  const workersRaw = values.workers ? Number(values.workers) : DEFAULT_WORKERS;
  if (!Number.isInteger(workersRaw) || workersRaw < 1 || workersRaw > 16) {
    throw new Error(`Invalid --workers ${values.workers}: expected integer 1..16`);
  }

  let datasets: DatasetName[] = [...ALL_DATASETS];
  if (values.only) {
    const requested = values.only
      .split(",")
      .map(s => s.trim())
      .filter(Boolean);
    for (const name of requested) {
      if (!ALL_DATASETS.includes(name as DatasetName)) {
        throw new Error(`Unknown dataset in --only: ${name} (allowed: ${ALL_DATASETS.join(", ")})`);
      }
    }
    datasets = requested as DatasetName[];
  }

  return {
    config: values.config,
    allowRemote: Boolean(values["allow-remote"]),
    dryRun: Boolean(values["dry-run"]),
    status: Boolean(values.status),
    workers: workersRaw,
    datasets,
    json: Boolean(values.json),
  };
}

function formatOfflineDryRun(bundle: ReasoningDatasetBundle, datasets: readonly DatasetName[]) {
  const selected = new Set(datasets);
  const rows: Array<{ scope: string; count: number; maxPayloadBytes: number; batches: number }> = [];

  if (selected.has("paperResultReviews")) {
    rows.push({
      scope: "paperResultReviews",
      count: bundle.paperResultReviews.length,
      maxPayloadBytes: maxPayloadBytesOf(bundle.paperResultReviews),
      batches: byteBatches(bundle.paperResultReviews, DEFAULT_BATCH_ITEMS, DEFAULT_BATCH_BYTES).length,
    });
  }
  if (selected.has("enrolmentEnvelopes")) {
    rows.push({
      scope: "enrolmentEnvelopes",
      count: bundle.enrolmentEnvelopes.length,
      maxPayloadBytes: maxPayloadBytesOf(bundle.enrolmentEnvelopes),
      batches: byteBatches(bundle.enrolmentEnvelopes, DEFAULT_BATCH_ITEMS, DEFAULT_BATCH_BYTES).length,
    });
  }
  if (selected.has("regulatoryRecords")) {
    rows.push({
      scope: "regulatoryRecords",
      count: bundle.regulatoryRecords.length,
      maxPayloadBytes: maxPayloadBytesOf(bundle.regulatoryRecords),
      batches: byteBatches(bundle.regulatoryRecords, DEFAULT_BATCH_ITEMS, DEFAULT_BATCH_BYTES).length,
    });
  }
  if (selected.has("siteContent")) {
    for (const category of OWNED_SITE_CONTENT_CATEGORIES) {
      const scoped = bundle.siteContent.filter(r => r.category === category);
      rows.push({
        scope: `siteContent:${category}`,
        count: scoped.length,
        maxPayloadBytes: maxPayloadBytesOf(scoped),
        batches: byteBatches(scoped, DEFAULT_BATCH_ITEMS, DEFAULT_BATCH_BYTES).length,
      });
    }
  }
  return rows;
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const t0 = performance.now();
  const bundle = await buildAllReasoningDatasets();

  // Offline --dry-run (no --config and no env creds) prints local validation summary without touching network.
  if (opts.dryRun && !opts.config && !process.env.ONCO_MIRROR_SITE) {
    const offline = formatOfflineDryRun(bundle, opts.datasets);
    const out = {
      mode: "dry-run-offline",
      ms: Math.round(performance.now() - t0),
      maxPayloadLimitBytes: MAX_PAYLOAD_BYTES,
      meta: bundle.meta,
      scopes: offline,
    };
    if (opts.json) {
      console.log(JSON.stringify(out, null, 2));
    } else {
      console.log(`site-sync-reasoning [dry-run offline] (${out.ms}ms, limit < ${MAX_PAYLOAD_BYTES} bytes)`);
      for (const s of offline) {
        console.log(
          `  ${s.scope.padEnd(36)} rows=${String(s.count).padStart(5)}  maxBytes=${String(s.maxPayloadBytes).padStart(6)}  batches=${s.batches}`,
        );
      }
      console.log(`  review V2 decisions total: ${bundle.meta.totalReviewDecisions}`);
      console.log(`  enrolmentEnvelopes waves: ${JSON.stringify(bundle.meta.envelopeCountsByWave)}`);
    }
    return;
  }

  const cfg = loadConfig(opts.config);
  const rpc = createRpcClient(cfg.site, cfg.token, "/mirror", {
    allowRemote: opts.allowRemote || opts.dryRun || opts.status,
  });

  const summaries = await syncReasoningDatasets(rpc, bundle, {
    datasets: opts.datasets,
    workers: opts.workers,
    dryRun: opts.dryRun,
    statusOnly: opts.status,
  });

  const mode = opts.status ? "status" : opts.dryRun ? "dry-run" : "sync";
  const elapsedMs = Math.round(performance.now() - t0);
  const report = {
    mode,
    site: cfg.site,
    ms: elapsedMs,
    workers: opts.workers,
    meta: bundle.meta,
    scopes: summaries,
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`site-sync-reasoning [${mode}] -> ${cfg.site} (${elapsedMs}ms, workers=${opts.workers})`);
    for (const s of summaries) {
      console.log(
        `  ${s.scope.padEnd(36)} local=${String(s.localCount).padStart(5)} remoteBefore=${String(s.remoteBefore).padStart(5)} +${s.inserted} ~${s.updated} =${s.unchanged} -${s.pruned} remoteAfter=${s.remoteAfter} maxBytes=${s.maxPayloadBytes} batches=${s.batches}`,
      );
    }
    console.log(`  review V2 decisions total: ${bundle.meta.totalReviewDecisions}`);
    console.log(`  enrolmentEnvelopes waves: ${JSON.stringify(bundle.meta.envelopeCountsByWave)}`);
  }
}

if (import.meta.main) {
  main().catch(err => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
