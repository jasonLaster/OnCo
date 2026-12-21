/**
 * Idempotent Bun/TypeScript sync CLI for OnCo rare disease dossiers, surveillance schedules,
 * and `rare-meta` site content into Convex (`rareDossiers` + `siteContent` scoped strictly
 * to `category: "rare-meta"`).
 *
 * Usage:
 *   bun run packages/convex-mirror/src/site-sync-rare.ts --dry-run
 *   bun run packages/convex-mirror/src/site-sync-rare.ts --config FILE --allow-remote [--workers 4]
 *   bun run packages/convex-mirror/src/site-sync-rare.ts --status --config FILE --allow-remote
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import type { Dossier } from "../../../src/data/rare/dossiers";
import type { Generated } from "../../../src/data/rare/generated";
import type { Schedule } from "../../../src/lib/surveillance";
import { canonical } from "../convex/lib/canonical.js";
import {
  byteBatches,
  createRpcClient,
  loadConfig,
  mapPool,
  queryPublic,
  REPO_ROOT,
  sha256Hex,
  type RpcClient,
} from "./client";

export const RARE_META_CATEGORY = "rare-meta" as const;
export const MAX_PAYLOAD_BYTES = 750_000;
export const UPSERT_MAX_ITEMS = 50;
export const UPSERT_MAX_BYTES = 600_000;
export const PRUNE_MAX_ITEMS = 500;
export const SEARCH_TEXT_MAX_CHARS = 4_000;

export type Signoff = { by: string; role: string; on: string };

export type StudyLine = {
  disease: string;
  kind: string;
  line: string;
};

export type StudyRecord = {
  title?: string;
  status: string;
  updated?: string;
  phase?: string;
  enrolled?: number;
  min: string | null;
  max: string | null;
  countries: string[];
  sites: Array<{ name: string; city: string; country: string }>;
};

export type HubEntitySummary = {
  id: string;
  name: string;
  aka?: readonly string[];
  tldr?: string;
  notes?: readonly string[];
};

export type RareDossierPayload = {
  slug: string;
  name: string;
  sourceKind: "generated" | "hand";
  hub: string;
  orpha?: string;
  synonyms: string[];
  generated?: string;
  model?: string;
  signed: Signoff | null;
  dossier: Dossier;
  schedule: Schedule | null;
  studies: Array<{
    nct: string;
    kind: string;
    line: string;
    registry: StudyRecord | null;
  }>;
  raw?: Generated;
  generatedSchedule?: Schedule | null;
  rawOmittedReason?: string;
};

export type RareDossierRow = {
  slug: string;
  name: string;
  sourceKind: "generated" | "hand";
  orpha?: string;
  hub?: string;
  hasSignoff: boolean;
  surveillanceCount: number;
  searchText: string;
  sha256: string;
  payloadJson: string;
};

export type RareMetaRow = {
  slug: string;
  category: typeof RARE_META_CATEGORY;
  itemCount: number;
  sha256: string;
  payloadJson: string;
};

export type RareSources = {
  generated: Generated[];
  handDossiers: Record<string, Dossier>;
  schedules: Schedule[];
  signoffs: Record<string, Signoff>;
  studyLines: Record<string, StudyLine>;
  studiesJson: Record<string, StudyRecord>;
  hubEntities: Map<string, HubEntitySummary>;
  rareHub?: Record<string, unknown>;
  sections?: ReadonlyArray<{ kind: string; title: string }>;
};

export type RareDatasetStats = {
  totalDossiers: number;
  handCount: number;
  generatedOnlyCount: number;
  generatedFilesCount: number;
  overlappedSlugs: string[];
  signedCount: number;
  surveillanceScheduleCount: number;
  surveillanceCheckTotal: number;
  handSurveillanceCheckTotal: number;
  generatedSurveillanceCheckTotal: number;
  rareMetaCount: number;
  rareMetaSlugs: string[];
  maxDossierPayloadBytes: number;
  maxDossierPayloadSlug: string;
  maxMetaPayloadBytes: number;
  trimmedDossierSlugs: string[];
};

export type RareDataset = {
  dossiers: RareDossierRow[];
  meta: RareMetaRow[];
  stats: RareDatasetStats;
};

export type HashRow = { key: string; sha256: string };

export type TableDiff<T> = {
  toUpsert: T[];
  toPrune: string[];
  unchanged: number;
  remoteCount: number;
  localCount: number;
};

export type TableSyncResult = {
  table: "rareDossiers" | "siteContent";
  category?: typeof RARE_META_CATEGORY;
  localCount: number;
  remoteBefore: number;
  inserted: number;
  updated: number;
  unchanged: number;
  pruned: number;
  upsertBatches: number;
  pruneBatches: number;
};

const ORPHA_RE = /\bORPHA:(\d+)\b/i;

function clip(text: string, max: number): string {
  return text.length > max ? text.slice(0, max - 1) + "…" : text;
}

function cleanText(parts: Array<string | number | undefined | null>, max = SEARCH_TEXT_MAX_CHARS): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    if (part === undefined || part === null) continue;
    const normalized = String(part).replace(/\s+/g, " ").trim();
    if (!normalized) continue;
    const key = normalized.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(normalized);
  }
  return clip(out.join(" "), max);
}

function uniqueStrings(values: ReadonlyArray<string | undefined | null>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of values) {
    if (!v) continue;
    const trimmed = v.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

export function extractOrphaFromNotes(notes?: readonly string[]): string | undefined {
  if (!notes) return undefined;
  for (const note of notes) {
    const match = note.match(ORPHA_RE);
    if (match?.[1]) return match[1];
  }
  return undefined;
}

function stripUndefined(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

export function computeRowSha256(fields: Record<string, unknown>): string {
  return sha256Hex(canonical(stripUndefined(fields)));
}

function firstSrc(claim: { evidence?: Array<{ src: string }> } | undefined, fallback = ""): string {
  return claim?.evidence?.[0]?.src ?? fallback;
}

export function buildGeneratedDossierAndSchedule(g: Generated): {
  dossier: Dossier;
  schedule: Schedule | null;
} {
  const parts = [...new Set(g.body.map(b => b.part))];
  const fallbackSrc = firstSrc(g.tldr);
  const dossier: Dossier = {
    facts: g.facts.map(f => ({ value: f.value, label: f.text, src: firstSrc(f, fallbackSrc) })),
    urgent: g.urgent.map(u => ({ sign: u.sign, why: u.text, src: firstSrc(u, fallbackSrc) })),
    ages: g.ages.map(a => ({ age: a.age, title: a.title, text: a.text, src: firstSrc(a, fallbackSrc) })),
    body: parts.map(part => ({
      part,
      items: g.body
        .filter(b => b.part === part)
        .map(b => ({ name: b.name, text: b.text, src: firstSrc(b, fallbackSrc) })),
    })),
    diagnosis: {
      intro: "",
      groups: g.diagnosis.length ? [{ title: "What to know", items: g.diagnosis.map(d => d.text) }] : [],
      note: "",
      src: g.diagnosis[0] ? firstSrc(g.diagnosis[0], fallbackSrc) : fallbackSrc,
    },
    treatments: g.treatments.map(t => ({
      name: t.name,
      use: t.use,
      shows: t.text,
      watch: t.watch,
      standing: t.standing as Dossier["treatments"][number]["standing"],
      src: firstSrc(t, fallbackSrc),
    })),
    results: [],
    disputes: g.differ.map(d => ({
      q: d.q,
      a: d.a.text,
      b: d.b.text,
      now: "",
      srcs: [...new Set([firstSrc(d.a, fallbackSrc), firstSrc(d.b, fallbackSrc)].filter(Boolean))],
    })),
    ask: g.ask,
    help: [],
    how: {
      steps: g.how.map(h => h.text),
      src: g.how[0] ? firstSrc(g.how[0], fallbackSrc) : fallbackSrc,
    },
    family: g.family.map(f => ({ q: f.q, a: f.text, src: firstSrc(f, fallbackSrc) })),
    living: g.living.map(l => ({ title: l.title, text: l.text, src: firstSrc(l, fallbackSrc) })),
    alike: g.alike.map(a => ({ name: a.name, tell: a.text, src: firstSrc(a, fallbackSrc) })),
    history: [],
    unknowns: g.unknowns.map(u => u.text),
    sources: g.sources,
  };

  const schedule: Schedule | null = g.checks.length
    ? {
        subject: g.slug,
        note: "From published recommendations. A specialist may advise more or fewer.",
        checks: g.checks.map(c => ({
          organ: c.organ,
          test: c.test,
          who: c.who,
          start: c.start,
          repeat: c.repeat,
          src: firstSrc(c, fallbackSrc),
        })),
        sources: Object.fromEntries(
          g.checks
            .map(c => firstSrc(c, fallbackSrc))
            .filter(k => Boolean(k && g.sources[k]))
            .map(k => [k, g.sources[k]]),
        ),
      }
    : null;

  return { dossier, schedule };
}

export function fitPayloadJson(
  payload: RareDossierPayload,
  maxBytes = MAX_PAYLOAD_BYTES,
): { payloadJson: string; bytes: number; trimmed: boolean } {
  const fullJson = JSON.stringify(payload);
  const fullBytes = Buffer.byteLength(fullJson, "utf8");
  if (fullBytes <= maxBytes) {
    return { payloadJson: fullJson, bytes: fullBytes, trimmed: false };
  }

  if (payload.raw) {
    // Keep the full structured dossier + surveillance schedule; omit duplicated raw claim/evidence JSON
    // only if the combined payload would exceed the safety cap well below Convex's 1 MiB limit.
    const { raw: _omitted, ...rest } = payload;
    const compact: RareDossierPayload = {
      ...rest,
      rawOmittedReason: `raw JSON omitted because full payload (${fullBytes} bytes) exceeded ${maxBytes} byte cap`,
    };
    const compactJson = JSON.stringify(compact);
    const compactBytes = Buffer.byteLength(compactJson, "utf8");
    if (compactBytes <= maxBytes) {
      return { payloadJson: compactJson, bytes: compactBytes, trimmed: true };
    }
    throw new Error(
      `Rare dossier ${payload.slug} payload still exceeds ${maxBytes} bytes even after omitting raw (${compactBytes} bytes)`,
    );
  }

  throw new Error(`Rare dossier ${payload.slug} payload (${fullBytes} bytes) exceeds ${maxBytes} byte cap`);
}

function buildSearchText(input: {
  slug: string;
  name: string;
  hub: string;
  orpha?: string;
  synonyms: readonly string[];
  tldr?: string;
  dossier: Dossier;
  schedule: Schedule | null;
}): string {
  const parts: Array<string | undefined> = [
    input.name,
    input.slug,
    input.hub !== input.slug ? input.hub : undefined,
    input.orpha ? `ORPHA:${input.orpha}` : undefined,
    input.orpha,
    ...input.synonyms,
    input.tldr,
    ...input.dossier.facts.flatMap(f => [f.value, f.label]),
    ...input.dossier.how.steps,
    ...input.dossier.body.flatMap(b => [b.part, ...b.items.map(i => i.name)]),
    ...input.dossier.treatments.flatMap(t => [t.name, t.use]),
    ...input.dossier.alike.map(a => a.name),
    ...(input.schedule?.checks.flatMap(c => [c.organ, c.test]) ?? []),
  ];
  return cleanText(parts, SEARCH_TEXT_MAX_CHARS);
}

export function buildRareDataset(sources: RareSources, maxPayloadBytes = MAX_PAYLOAD_BYTES): RareDataset {
  const generatedBySlug = new Map<string, Generated>();
  for (const g of sources.generated) {
    if (!g.slug || !g.slug.trim()) {
      throw new Error("Generated rare dossier missing slug");
    }
    if (generatedBySlug.has(g.slug)) {
      throw new Error(`Duplicate generated rare dossier slug: ${g.slug}`);
    }
    generatedBySlug.set(g.slug, g);
  }

  const scheduleBySubject = new Map<string, Schedule>();
  for (const s of sources.schedules) {
    scheduleBySubject.set(s.subject, s);
  }

  const studiesByDisease = new Map<
    string,
    Array<{ nct: string; kind: string; line: string; registry: StudyRecord | null }>
  >();
  for (const [nct, line] of Object.entries(sources.studyLines).sort(([a], [b]) => a.localeCompare(b))) {
    const list = studiesByDisease.get(line.disease) ?? [];
    list.push({
      nct,
      kind: line.kind,
      line: line.line,
      registry: sources.studiesJson[nct] ?? null,
    });
    studiesByDisease.set(line.disease, list);
  }

  const handSlugs = Object.keys(sources.handDossiers).sort((a, b) => a.localeCompare(b));
  const handSlugSet = new Set(handSlugs);
  const overlappedSlugs: string[] = [];
  const trimmedDossierSlugs: string[] = [];

  const dossiers: RareDossierRow[] = [];
  let maxDossierPayloadBytes = 0;
  let maxDossierPayloadSlug = "";
  let handSurveillanceCheckTotal = 0;
  let generatedSurveillanceCheckTotal = 0;

  // 1. Hand-authored dossiers (authoritative when a disease also has a generated JSON;
  //    the underlying generated JSON is preserved inside `payload.raw` so nothing is lost).
  for (const slug of handSlugs) {
    const dossier = sources.handDossiers[slug];
    const genMatch = generatedBySlug.get(slug);
    if (genMatch) overlappedSlugs.push(slug);

    const hub = genMatch?.hub ?? slug;
    const hubEntity = sources.hubEntities.get(hub) ?? sources.hubEntities.get(slug);
    const name = genMatch?.name ?? hubEntity?.name ?? slug;
    const orpha = genMatch?.orpha ?? extractOrphaFromNotes(hubEntity?.notes);
    const synonyms = uniqueStrings([...(genMatch?.synonyms ?? []), ...(hubEntity?.aka ?? [])]);
    const signed = sources.signoffs[slug] ?? null;
    const generatedSchedule = genMatch ? buildGeneratedDossierAndSchedule(genMatch).schedule : null;
    const schedule = scheduleBySubject.get(slug) ?? scheduleBySubject.get(hub) ?? generatedSchedule;
    const surveillanceCount = schedule?.checks.length ?? 0;
    handSurveillanceCheckTotal += surveillanceCount;

    const payload: RareDossierPayload = {
      slug,
      name,
      sourceKind: "hand",
      hub,
      ...(orpha !== undefined && { orpha }),
      synonyms,
      ...(genMatch && { generated: genMatch.generated, model: genMatch.model }),
      signed,
      dossier,
      schedule,
      studies: studiesByDisease.get(slug) ?? [],
      ...(genMatch && { raw: genMatch, generatedSchedule }),
    };

    const fitted = fitPayloadJson(payload, maxPayloadBytes);
    if (fitted.trimmed) trimmedDossierSlugs.push(slug);
    if (fitted.bytes > maxDossierPayloadBytes) {
      maxDossierPayloadBytes = fitted.bytes;
      maxDossierPayloadSlug = slug;
    }

    const searchText = buildSearchText({
      slug,
      name,
      hub,
      orpha,
      synonyms,
      tldr: hubEntity?.tldr ?? genMatch?.tldr?.text,
      dossier,
      schedule,
    });

    const rowWithoutHash = {
      slug,
      name,
      sourceKind: "hand" as const,
      ...(orpha !== undefined && { orpha }),
      hub,
      hasSignoff: signed !== null,
      surveillanceCount,
      searchText,
      payloadJson: fitted.payloadJson,
    };
    dossiers.push({
      ...rowWithoutHash,
      sha256: computeRowSha256(rowWithoutHash),
    });
  }

  // 2. Generated dossiers (all remaining JSON files in `src/data/rare/generated/*.json`).
  const generatedOnly = [...generatedBySlug.values()]
    .filter(g => !handSlugSet.has(g.slug))
    .sort((a, b) => a.slug.localeCompare(b.slug));

  for (const g of generatedOnly) {
    const { dossier, schedule: genSchedule } = buildGeneratedDossierAndSchedule(g);
    const hub = g.hub ?? g.slug;
    const hubEntity = sources.hubEntities.get(hub) ?? sources.hubEntities.get(g.slug);
    const orpha = g.orpha?.trim() || undefined;
    const synonyms = uniqueStrings([...(g.synonyms ?? []), ...(hubEntity?.aka ?? [])]);
    const signed = sources.signoffs[g.slug] ?? null;
    const schedule = scheduleBySubject.get(g.slug) ?? scheduleBySubject.get(hub) ?? genSchedule;
    const surveillanceCount = schedule?.checks.length ?? 0;
    generatedSurveillanceCheckTotal += surveillanceCount;

    const payload: RareDossierPayload = {
      slug: g.slug,
      name: g.name,
      sourceKind: "generated",
      hub,
      ...(orpha !== undefined && { orpha }),
      synonyms,
      generated: g.generated,
      model: g.model,
      signed,
      dossier,
      schedule,
      studies: studiesByDisease.get(g.slug) ?? [],
      raw: g,
    };

    const fitted = fitPayloadJson(payload, maxPayloadBytes);
    if (fitted.trimmed) trimmedDossierSlugs.push(g.slug);
    if (fitted.bytes > maxDossierPayloadBytes) {
      maxDossierPayloadBytes = fitted.bytes;
      maxDossierPayloadSlug = g.slug;
    }

    const searchText = buildSearchText({
      slug: g.slug,
      name: g.name,
      hub,
      orpha,
      synonyms,
      tldr: g.tldr?.text ?? hubEntity?.tldr,
      dossier,
      schedule,
    });

    const rowWithoutHash = {
      slug: g.slug,
      name: g.name,
      sourceKind: "generated" as const,
      ...(orpha !== undefined && { orpha }),
      hub,
      hasSignoff: signed !== null,
      surveillanceCount,
      searchText,
      payloadJson: fitted.payloadJson,
    };
    dossiers.push({
      ...rowWithoutHash,
      sha256: computeRowSha256(rowWithoutHash),
    });
  }

  dossiers.sort((a, b) => a.slug.localeCompare(b.slug));

  // Hard invariant: zero duplicate slugs.
  const seenSlugs = new Set<string>();
  for (const row of dossiers) {
    if (seenSlugs.has(row.slug)) {
      throw new Error(`Duplicate rareDossiers slug detected: ${row.slug}`);
    }
    seenSlugs.add(row.slug);
  }

  const signedCount = dossiers.filter(d => d.hasSignoff).length;
  const surveillanceScheduleCount = dossiers.filter(d => d.surveillanceCount > 0).length;
  const surveillanceCheckTotal = handSurveillanceCheckTotal + generatedSurveillanceCheckTotal;

  // 3. `siteContent` rows — strictly `category: "rare-meta"` ONLY.
  const makeMetaRow = (slug: string, itemCount: number, payload: unknown): RareMetaRow => {
    const payloadJson = JSON.stringify(payload);
    const bytes = Buffer.byteLength(payloadJson, "utf8");
    if (bytes > maxPayloadBytes) {
      throw new Error(`siteContent ${slug} payload (${bytes} bytes) exceeds ${maxPayloadBytes} byte cap`);
    }
    const base = {
      slug,
      category: RARE_META_CATEGORY,
      itemCount,
      payloadJson,
    };
    return {
      ...base,
      sha256: computeRowSha256(base),
    };
  };

  const studyCount = Object.keys(sources.studiesJson).length;
  const signoffCount = Object.keys(sources.signoffs).length;

  const meta: RareMetaRow[] = [
    makeMetaRow("rare/studies", studyCount, {
      count: studyCount,
      lineCount: Object.keys(sources.studyLines).length,
      studies: sources.studiesJson,
      lines: sources.studyLines,
    }),
    makeMetaRow("rare/signoff", signoffCount, {
      count: signoffCount,
      signoffs: sources.signoffs,
    }),
    makeMetaRow("rare/meta", dossiers.length, {
      totalDossiers: dossiers.length,
      handCount: handSlugs.length,
      generatedOnlyCount: generatedOnly.length,
      generatedFilesCount: sources.generated.length,
      overlappedSlugs,
      handSlugs,
      signedCount,
      surveillanceScheduleCount,
      surveillanceCheckTotal,
      handSurveillanceCheckTotal,
      generatedSurveillanceCheckTotal,
      studyCount,
      ...(sources.rareHub && { rareHub: sources.rareHub }),
      ...(sources.sections && { sections: sources.sections }),
    }),
  ].sort((a, b) => a.slug.localeCompare(b.slug));

  const maxMetaPayloadBytes = meta.reduce(
    (max, row) => Math.max(max, Buffer.byteLength(row.payloadJson, "utf8")),
    0,
  );

  return {
    dossiers,
    meta,
    stats: {
      totalDossiers: dossiers.length,
      handCount: handSlugs.length,
      generatedOnlyCount: generatedOnly.length,
      generatedFilesCount: sources.generated.length,
      overlappedSlugs,
      signedCount,
      surveillanceScheduleCount,
      surveillanceCheckTotal,
      handSurveillanceCheckTotal,
      generatedSurveillanceCheckTotal,
      rareMetaCount: meta.length,
      rareMetaSlugs: meta.map(m => m.slug),
      maxDossierPayloadBytes,
      maxDossierPayloadSlug,
      maxMetaPayloadBytes,
      trimmedDossierSlugs,
    },
  };
}

export function loadGeneratedJsons(dir = join(REPO_ROOT, "src", "data", "rare", "generated")): Generated[] {
  const files = readdirSync(dir)
    .filter(f => f.endsWith(".json"))
    .sort((a, b) => a.localeCompare(b));
  return files.map(file => JSON.parse(readFileSync(join(dir, file), "utf8")) as Generated);
}

export async function loadRareSources(): Promise<RareSources> {
  const generated = loadGeneratedJsons();
  const [{ DOSSIERS }, { rareHub }, { STUDY_LINES }, { SCHEDULES }, { RARE_SECTIONS }, { graph }] =
    await Promise.all([
      import("../../../src/data/rare/dossiers"),
      import("../../../src/data/rare/generated"),
      import("../../../src/data/rare/studies"),
      import("../../../src/data/surveillance"),
      import("../../../src/lib/rare-diseases"),
      import("../../../src/lib/graph"),
    ]);

  const studiesJson = JSON.parse(
    readFileSync(resolve(REPO_ROOT, "src/data/rare/studies.json"), "utf8"),
  ) as Record<string, StudyRecord>;
  const signoffs = JSON.parse(
    readFileSync(resolve(REPO_ROOT, "src/data/rare/signoff.json"), "utf8"),
  ) as Record<string, Signoff>;

  const g = graph();
  const hubIds = new Set<string>([
    ...Object.keys(DOSSIERS),
    ...generated.map(item => item.hub ?? item.slug),
    ...generated.map(item => item.slug),
    ...SCHEDULES.map(s => s.subject),
  ]);
  const hubEntities = new Map<string, HubEntitySummary>();
  for (const id of hubIds) {
    const entity = g.get(id);
    if (entity) {
      hubEntities.set(id, {
        id: entity.id,
        name: entity.name,
        aka: entity.aka,
        tldr: entity.tldr,
        notes: entity.notes,
      });
    }
  }

  return {
    generated,
    handDossiers: DOSSIERS,
    schedules: SCHEDULES,
    signoffs,
    studyLines: STUDY_LINES,
    studiesJson,
    hubEntities,
    rareHub: rareHub as unknown as Record<string, unknown>,
    sections: RARE_SECTIONS,
  };
}

export async function fetchSiteHashes(
  rpc: RpcClient,
  table: "rareDossiers" | "siteContent",
  category?: typeof RARE_META_CATEGORY,
): Promise<Map<string, string>> {
  if (table === "siteContent" && category !== RARE_META_CATEGORY) {
    throw new Error(`Refusing unscoped siteHashes on siteContent; category must be "${RARE_META_CATEGORY}"`);
  }
  const hashes = new Map<string, string>();
  let cursor: string | null = null;
  while (true) {
    const args: Record<string, unknown> = {
      table,
      cursor,
      numItems: 500,
      ...(category !== undefined && { category }),
    };
    const page = await rpc<{ rows: HashRow[]; isDone: boolean; continueCursor: string }>("siteHashes", args);
    for (const row of page.rows) {
      hashes.set(row.key, row.sha256);
    }
    if (page.isDone) return hashes;
    cursor = page.continueCursor;
  }
}

export function diffRows<T extends { slug: string; sha256: string }>(
  localRows: readonly T[],
  remoteHashes: ReadonlyMap<string, string>,
): TableDiff<T> {
  const localKeys = new Set<string>();
  const toUpsert: T[] = [];
  let unchanged = 0;

  for (const row of localRows) {
    localKeys.add(row.slug);
    if (remoteHashes.get(row.slug) === row.sha256) {
      unchanged++;
    } else {
      toUpsert.push(row);
    }
  }

  const toPrune: string[] = [];
  for (const key of remoteHashes.keys()) {
    if (!localKeys.has(key)) toPrune.push(key);
  }
  toPrune.sort((a, b) => a.localeCompare(b));

  return {
    toUpsert,
    toPrune,
    unchanged,
    remoteCount: remoteHashes.size,
    localCount: localRows.length,
  };
}

function chunkKeys(keys: readonly string[], maxItems: number): string[][] {
  const out: string[][] = [];
  for (let i = 0; i < keys.length; i += maxItems) {
    out.push(keys.slice(i, i + maxItems));
  }
  return out;
}

export async function syncTable<T extends { slug: string; sha256: string }>(
  rpc: RpcClient,
  table: "rareDossiers" | "siteContent",
  localRows: readonly T[],
  opts: {
    category?: typeof RARE_META_CATEGORY;
    workers?: number;
    maxItems?: number;
    maxBytes?: number;
    log?: (line: string) => void;
  } = {},
): Promise<TableSyncResult> {
  if (table === "siteContent") {
    if (opts.category !== RARE_META_CATEGORY) {
      throw new Error(`Refusing unscoped sync on siteContent; category must be "${RARE_META_CATEGORY}"`);
    }
    for (const row of localRows) {
      const cat = (row as unknown as { category?: string }).category;
      if (cat !== RARE_META_CATEGORY) {
        throw new Error(`Refusing to upsert siteContent row ${row.slug} with category "${cat}"`);
      }
    }
  }

  const workers = opts.workers ?? 4;
  const maxItems = opts.maxItems ?? UPSERT_MAX_ITEMS;
  const maxBytes = opts.maxBytes ?? UPSERT_MAX_BYTES;
  const remoteHashes = await fetchSiteHashes(rpc, table, opts.category);
  const diff = diffRows(localRows, remoteHashes);

  const upsertBatches = byteBatches(diff.toUpsert, maxItems, maxBytes);
  let inserted = 0;
  let updated = 0;
  let batchUnchanged = 0;

  if (upsertBatches.length > 0) {
    let completed = 0;
    const results = await mapPool(upsertBatches, workers, async batch => {
      const res = await rpc<{ inserted: number; updated: number; unchanged: number }>("siteUpsertBatch", {
        table,
        rows: batch,
      });
      completed++;
      opts.log?.(
        `[site-sync-rare] ${table}${opts.category ? `(${opts.category})` : ""} upsert batch ${completed}/${upsertBatches.length} (+${res.inserted} ~${res.updated} =${res.unchanged})`,
      );
      return res;
    });
    for (const r of results) {
      inserted += r.inserted;
      updated += r.updated;
      batchUnchanged += r.unchanged;
    }
  }

  const pruneBatches = chunkKeys(diff.toPrune, PRUNE_MAX_ITEMS);
  let pruned = 0;
  if (pruneBatches.length > 0) {
    const results = await mapPool(pruneBatches, workers, async keys => {
      const res = await rpc<{ deleted: number }>("sitePrune", { table, keys });
      return res.deleted;
    });
    for (const count of results) pruned += count;
  }

  return {
    table,
    ...(opts.category !== undefined && { category: opts.category }),
    localCount: localRows.length,
    remoteBefore: remoteHashes.size,
    inserted,
    updated,
    unchanged: diff.unchanged + batchUnchanged,
    pruned,
    upsertBatches: upsertBatches.length,
    pruneBatches: pruneBatches.length,
  };
}

export async function syncRareAll(
  rpc: RpcClient,
  dataset: RareDataset,
  opts: { workers?: number; log?: (line: string) => void } = {},
): Promise<{ rareDossiers: TableSyncResult; rareMeta: TableSyncResult }> {
  const rareDossiers = await syncTable(rpc, "rareDossiers", dataset.dossiers, {
    workers: opts.workers ?? 4,
    log: opts.log,
  });
  const rareMeta = await syncTable(rpc, "siteContent", dataset.meta, {
    category: RARE_META_CATEGORY,
    workers: opts.workers ?? 4,
    log: opts.log,
  });
  return { rareDossiers, rareMeta };
}

export async function getRareStatus(
  rpc: RpcClient,
  dataset: RareDataset,
  convexUrl?: string,
): Promise<{
  rareDossiers: {
    localCount: number;
    remoteCount: number;
    toUpsert: number;
    toPrune: number;
    unchanged: number;
    inSync: boolean;
  };
  rareMeta: {
    category: typeof RARE_META_CATEGORY;
    localCount: number;
    remoteCount: number;
    toUpsert: number;
    toPrune: number;
    unchanged: number;
    inSync: boolean;
  };
  publicCheck?: {
    handSampleFound: boolean;
    generatedSampleFound: boolean;
    rareMetaCount: number;
  };
}> {
  const [remoteDossiers, remoteMeta] = await Promise.all([
    fetchSiteHashes(rpc, "rareDossiers"),
    fetchSiteHashes(rpc, "siteContent", RARE_META_CATEGORY),
  ]);
  const dossierDiff = diffRows(dataset.dossiers, remoteDossiers);
  const metaDiff = diffRows(dataset.meta, remoteMeta);

  let publicCheck:
    | { handSampleFound: boolean; generatedSampleFound: boolean; rareMetaCount: number }
    | undefined;
  if (convexUrl) {
    const handSlug = dataset.dossiers.find(d => d.sourceKind === "hand")?.slug;
    const genSlug = dataset.dossiers.find(d => d.sourceKind === "generated")?.slug;
    const [handRes, genRes, metaRes] = await Promise.all([
      handSlug
        ? queryPublic<unknown>(convexUrl, "site:getRareDossier", { slug: handSlug })
        : Promise.resolve({ value: null, ms: 0 }),
      genSlug
        ? queryPublic<unknown>(convexUrl, "site:getRareDossier", { slug: genSlug })
        : Promise.resolve({ value: null, ms: 0 }),
      queryPublic<{ items: unknown[] }>(convexUrl, "site:listSiteContent", {
        category: RARE_META_CATEGORY,
        limit: 50,
      }),
    ]);
    publicCheck = {
      handSampleFound: handRes.value !== null,
      generatedSampleFound: genRes.value !== null,
      rareMetaCount: metaRes.value.items.length,
    };
  }

  return {
    rareDossiers: {
      localCount: dossierDiff.localCount,
      remoteCount: dossierDiff.remoteCount,
      toUpsert: dossierDiff.toUpsert.length,
      toPrune: dossierDiff.toPrune.length,
      unchanged: dossierDiff.unchanged,
      inSync: dossierDiff.toUpsert.length === 0 && dossierDiff.toPrune.length === 0,
    },
    rareMeta: {
      category: RARE_META_CATEGORY,
      localCount: metaDiff.localCount,
      remoteCount: metaDiff.remoteCount,
      toUpsert: metaDiff.toUpsert.length,
      toPrune: metaDiff.toPrune.length,
      unchanged: metaDiff.unchanged,
      inSync: metaDiff.toUpsert.length === 0 && metaDiff.toPrune.length === 0,
    },
    ...(publicCheck && { publicCheck }),
  };
}

function parsePositiveInt(raw: string, flag: string): number {
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n < 1) {
    throw new Error(`Expected a positive integer for --${flag}`);
  }
  return n;
}

const USAGE = `Usage: bun run packages/convex-mirror/src/site-sync-rare.ts [options]
  --config FILE       Path to Convex mirror config JSON ({ site, token })
  --convex-url URL    Explicit Convex cloud URL for public query spot-checks
  --allow-remote      Allow syncing against non-loopback HTTPS Convex deployments
  --dry-run           Build and validate locally without calling remote mutations
  --status            Compare local dataset hashes against Convex (read-only)
  --workers N         Concurrent batch workers (default: 4)
  --help              Show this help text`;

async function main() {
  const { values } = parseArgs({
    args: Bun.argv.slice(2),
    strict: true,
    options: {
      config: { type: "string" },
      "convex-url": { type: "string" },
      "allow-remote": { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      status: { type: "boolean", default: false },
      workers: { type: "string", default: "4" },
      help: { type: "boolean", default: false },
    },
  });

  if (values.help) {
    console.log(USAGE);
    return;
  }

  const workers = parsePositiveInt(values.workers, "workers");
  const t0 = performance.now();
  const sources = await loadRareSources();
  const dataset = buildRareDataset(sources);

  if (values["dry-run"]) {
    const dossierBatches = byteBatches(dataset.dossiers, UPSERT_MAX_ITEMS, UPSERT_MAX_BYTES);
    const metaBatches = byteBatches(dataset.meta, UPSERT_MAX_ITEMS, UPSERT_MAX_BYTES);
    console.log(
      JSON.stringify(
        {
          mode: "dry-run",
          seconds: Number(((performance.now() - t0) / 1000).toFixed(2)),
          stats: dataset.stats,
          plannedBatches: {
            rareDossiers: dossierBatches.length,
            rareMeta: metaBatches.length,
          },
          maxPayloadLimitBytes: MAX_PAYLOAD_BYTES,
          withinLimit:
            dataset.stats.maxDossierPayloadBytes <= MAX_PAYLOAD_BYTES &&
            dataset.stats.maxMetaPayloadBytes <= MAX_PAYLOAD_BYTES,
        },
        null,
        2,
      ),
    );
    return;
  }

  const config = loadConfig(values.config, values["convex-url"]);
  const allowRemote = Boolean(values["allow-remote"]);
  if (!config.local && (!allowRemote || new URL(config.site).protocol !== "https:")) {
    console.error("[site-sync-rare] Remote targets require HTTPS and --allow-remote");
    process.exitCode = 1;
    return;
  }

  const rpc = createRpcClient(config.site, config.token, "/mirror", { allowRemote });

  if (values.status) {
    const status = await getRareStatus(rpc, dataset, config.convexUrl);
    console.log(
      JSON.stringify(
        {
          mode: "status",
          site: config.site,
          seconds: Number(((performance.now() - t0) / 1000).toFixed(2)),
          stats: dataset.stats,
          ...status,
        },
        null,
        2,
      ),
    );
    return;
  }

  const synced = await syncRareAll(rpc, dataset, {
    workers,
    log: line => console.error(line),
  });
  console.log(
    JSON.stringify(
      {
        mode: "sync",
        site: config.site,
        workers,
        seconds: Number(((performance.now() - t0) / 1000).toFixed(2)),
        stats: dataset.stats,
        synced,
      },
      null,
      2,
    ),
  );
}

if (import.meta.main) {
  main().catch(err => {
    const msg = err instanceof Error ? err.message : String(err);
    // Avoid printing raw HTTP headers/secrets; only report concise error reason.
    console.error(`[site-sync-rare] Failed: ${msg.replace(/Bearer\s+\S+/gi, "Bearer [redacted]")}`);
    process.exitCode = 1;
  });
}
