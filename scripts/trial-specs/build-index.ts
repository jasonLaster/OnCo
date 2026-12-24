/**
 * Build compact, static derived indexes of trial protocol specs for the OnCo Explorer (`/trials`):
 *   1. `trial-specs-index.json` — all 7,287 corpus trials (7,113 releasable audited specs + 174 no-spec/unlandable
 *      trials with explicit `ss: "no-spec" | "unlandable"` status), using the exact `buildTrialSpecRow` release rules.
 *   2. `trial-specs-held-paper.json` — held paper-quoted model values from waves 1–3, strictly EXCLUDING any item
 *      judged P1 wrong by any audit, for research-preview display & feedback only (never drives eligibility filtering).
 *
 * Usage:
 *   node_modules/.bin/tsx scripts/trial-specs/build-index.ts \
 *     --waves ~/onco-evals/trial-specs/waves \
 *     --out packages/convex-explorer/public/data/trial-specs-index.json \
 *     --held-out packages/convex-explorer/public/data/trial-specs-held-paper.json \
 *     [--edition-dir PATH]
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { convexEdition } from "../../src/lib/convex-edition";
import type { Value } from "./assemble";
import {
  buildTrialSpecRow,
  classifyValue,
  collectRejectedAcrossAudits,
  semanticValueKey,
  valueKey,
  type GradedValue,
  type SpecFile,
} from "./export";
import type { Input } from "./inputs";
import { withheldTopic, type PassageTopic } from "./passages";
import { arg } from "./shared";

export type TrialSpecIndexDimension =
  | "age"
  | "ecog"
  | "kps"
  | "renal"
  | "cardiac"
  | "hepatic"
  | "pulmonary"
  | "cns"
  | "operability"
  | "biomarker"
  | "stage"
  | "schedule";

export type TrialSpecStatus = "no-spec" | "unlandable";

export type TrialSpecIndexEntry = {
  id: string;
  nct?: string;
  pmid?: string;
  label: string;
  name: string;
  cancers: string[];
  phase?: string;
  status?: string;
  ak: string;
  gs: string;
  w: string;
  /** Absent when releasable/audited; set for the 174 trials without a usable audited spec. */
  ss?: TrialSpecStatus;
  amin?: number;
  amax?: number;
  ecog?: number;
  kps?: number;
  crcl?: number;
  crclEx?: 1;
  lvef?: number;
  lvefEx?: 1;
  cp?: "A" | "B" | "C";
  ild?: "excluded" | "excluded-if-active" | "permitted";
  cns?: string;
  lepto?: "excluded" | "allowed";
  op?: "unresectable" | "operable-or-unresectable";
  st?: string[];
  bm?: [string, string][];
  pt?: PassageTopic[];
  wh?: TrialSpecIndexDimension[];
  cv: number;
  mv: number;
  /** Count of surviving held paper-quoted preview values (audit P1 excluded). */
  hv?: number;
  hg?: 1;
  gatePath?: string;
  gateClaims?: number;
};

export type TrialSpecIndexPayload = {
  version: 1;
  generatedAt: string;
  totalTrialsInCorpus: number;
  releasableCount: number;
  noSpecCount: number;
  unlandableCount: number;
  heldPaperValueCount: number;
  heldPaperTrialCount: number;
  cancerLabels: Record<string, string>;
  entries: TrialSpecIndexEntry[];
};

export type HeldPaperSpecValue = {
  path: string;
  value: unknown;
  quote: string;
  pmid?: string;
  pmcid?: string;
  sourceLabel: string;
  sourceUrl: string;
  grade: "OK" | "P2";
  tier: "held-paper-preview";
};

export type HeldPaperIndexPayload = {
  version: 1;
  generatedAt: string;
  totalValues: number;
  excludedP1Count: number;
  excludedUngradedCount: number;
  trialCount: number;
  byTrial: Record<string, HeldPaperSpecValue[]>;
};

export type TrialEntityMeta = {
  id: string;
  name?: string;
  nct?: string;
  cancers?: string[];
  phase?: string;
  status?: string;
};

/** Map a spec field path or passage topic to the filterable dimension(s) it affects. */
export function dimensionForSpecPath(path: string, topic?: PassageTopic): TrialSpecIndexDimension | undefined {
  if (topic === "cns") return "cns";
  if (topic === "surgery") return "operability";
  if (topic === "testing") return "biomarker";
  if (topic === "schedule") return "schedule";
  if (path.startsWith("fitness.age")) return "age";
  if (path === "fitness.ecogMax") return "ecog";
  if (path === "fitness.kpsMin") return "kps";
  if (path.startsWith("renal.") || path === "renal" || path === "unverified.renal") return "renal";
  if (path.startsWith("cardiac.") || path === "cardiac" || path === "unverified.cardiac") return "cardiac";
  if (path.startsWith("hepatic.") || path === "hepatic" || path === "unverified.hepatic") return "hepatic";
  if (path.startsWith("pulmonary.") || path === "pulmonary") return "pulmonary";
  if (path.startsWith("cns.") || path === "cns") return "cns";
  if (path.startsWith("diseaseGates.operability")) return "operability";
  if (path.startsWith("biomarkerGates[") || path === "biomarkerGates") return "biomarker";
  if (path.startsWith("diseaseGates.stageAtEntry")) return "stage";
  if (/^arms\[\d+\]\.schedules\[/.test(path)) return "schedule";
  return undefined;
}

/** Collect every filterable dimension where this trial had a held paper-quoted value or withheld passage class. */
export function collectWithheldDimensions(
  trialValues: Value[],
  grades: Map<string, string>,
  passageTopics: PassageTopic[] = [],
): TrialSpecIndexDimension[] {
  const dims = new Set<TrialSpecIndexDimension>();
  for (const topic of passageTopics) {
    const dim = dimensionForSpecPath("", topic);
    if (dim) dims.add(dim);
  }
  for (const v of trialValues) {
    const grade = grades.get(valueKey(v));
    const disposition = classifyValue(v, grade);
    if (disposition === "held-paper-model") {
      const dim = dimensionForSpecPath(v.path);
      if (dim) dims.add(dim);
      continue;
    }
    const topic = withheldTopic(v.path, v.value);
    if (topic && (disposition === "code-copied" || disposition === "registry-model")) {
      const dim = dimensionForSpecPath(v.path, topic);
      if (dim) dims.add(dim);
    }
  }
  return [...dims].sort();
}

/** Collect held paper-quoted values for research preview, strictly excluding any P1 audit-rejected or ungraded items. */
export function collectHeldPaperPreviewValues(
  trialValues: Value[],
  grades: Map<string, string>,
  rejectedInAnyAudit: Set<string>,
  specFile: SpecFile | undefined,
  input: Input | undefined,
): { items: HeldPaperSpecValue[]; excludedP1: number; excludedUngraded: number } {
  const items: HeldPaperSpecValue[] = [];
  let excludedP1 = 0;
  let excludedUngraded = 0;
  const seen = new Set<string>();
  const sources = specFile?.spec?.sources ?? [];

  for (const v of trialValues) {
    if (v.src !== "paper") continue;
    const grade = grades.get(valueKey(v));
    const semKey = semanticValueKey(v);
    if (grade === "P1" || rejectedInAnyAudit.has(semKey)) {
      excludedP1++;
      continue;
    }
    if (grade !== "OK" && grade !== "P2") {
      excludedUngraded++;
      continue;
    }
    if (seen.has(semKey)) continue;
    seen.add(semKey);

    const matchedSrc = sources.find(s => s.text === v.quote && !s.url.startsWith("https://clinicaltrials.gov/"));
    const pmid = input?.paper?.pmid;
    const pmcid = input?.paper?.pmcid;
    const sourceUrl =
      matchedSrc?.url ||
      (pmid ? `https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(pmid)}/` : "");
    const sourceLabel =
      matchedSrc?.label ||
      (pmid ? `PMID ${pmid}` : input?.paper?.title || "Linked paper");

    items.push({
      path: v.path,
      value: v.value,
      quote: v.quote,
      ...(pmid ? { pmid } : {}),
      ...(pmcid ? { pmcid } : {}),
      sourceLabel,
      sourceUrl,
      grade,
      tier: "held-paper-preview",
    });
  }

  return { items, excludedP1, excludedUngraded };
}

function loadEntityMeta(editionDir?: string): {
  trialsById: Map<string, TrialEntityMeta>;
  cancerLabels: Map<string, string>;
} {
  let entities: { id: string; kind: string; name?: string; nct?: string; cancers?: string[]; phase?: string; status?: string }[] = [];
  if (editionDir) {
    const entitiesFile = join(editionDir, "entities.json");
    if (existsSync(entitiesFile)) {
      entities = JSON.parse(readFileSync(entitiesFile, "utf8"));
    }
  } else {
    const edition = convexEdition();
    if (edition) {
      entities = edition.entities as unknown as typeof entities;
    }
  }
  const trialsById = new Map<string, TrialEntityMeta>();
  const cancerLabels = new Map<string, string>();
  for (const e of entities) {
    if (e.kind === "trial") {
      trialsById.set(e.id, {
        id: e.id,
        name: e.name,
        nct: e.nct,
        cancers: Array.isArray(e.cancers) ? e.cancers : [],
        phase: e.phase,
        status: e.status,
      });
    } else if (e.kind === "cancer" && e.name) {
      cancerLabels.set(e.id, e.name);
    }
  }
  return { trialsById, cancerLabels };
}

export function buildTrialSpecsIndex(opts: {
  wavesDir: string;
  auditRoots?: string[];
  editionDir?: string;
  generatedAt?: string;
}): { index: TrialSpecIndexPayload; heldPaper: HeldPaperIndexPayload } {
  const waveNames = readdirSync(opts.wavesDir)
    .filter(d => /^wave\d+$/.test(d))
    .sort();
  const rejectedInAnyAudit = collectRejectedAcrossAudits(opts.auditRoots ?? [resolve(opts.wavesDir, "..")]);
  const { trialsById, cancerLabels: allCancerLabels } = loadEntityMeta(opts.editionDir);

  let totalTrialsInCorpus = 0;
  let releasableCount = 0;
  let noSpecCount = 0;
  let unlandableCount = 0;
  let totalHeldValues = 0;
  let totalExcludedP1 = 0;
  let totalExcludedUngraded = 0;
  const entries: TrialSpecIndexEntry[] = [];
  const heldByTrial: Record<string, HeldPaperSpecValue[]> = {};
  const usedCancers = new Set<string>();

  for (const wave of waveNames) {
    const wdir = join(opts.wavesDir, wave);
    const itemsFile = join(wdir, "items.json");
    const auditFile = join(wdir, "audit.json");
    const specDir = join(wdir, "spec");
    const inDir = join(wdir, "in");
    if (!existsSync(specDir)) continue;

    const items = existsSync(itemsFile) ? (JSON.parse(readFileSync(itemsFile, "utf8")) as Value[]) : [];
    const auditData = existsSync(auditFile)
      ? (JSON.parse(readFileSync(auditFile, "utf8")) as { items?: GradedValue[] })
      : {};
    const grades = new Map<string, string>();
    for (const item of auditData.items ?? []) {
      grades.set(valueKey(item), item.grade);
    }
    const itemsByTrial = new Map<string, Value[]>();
    for (const v of items) {
      let arr = itemsByTrial.get(v.trialId);
      if (!arr) {
        arr = [];
        itemsByTrial.set(v.trialId, arr);
      }
      arr.push(v);
    }

    const inFiles = existsSync(inDir) ? readdirSync(inDir).filter(f => f.endsWith(".json")) : [];
    const specFiles = readdirSync(specDir).filter(f => f.endsWith(".json"));
    const trialIds = [...new Set([...inFiles, ...specFiles].map(f => f.replace(/\.json$/, "")))].sort();

    for (const trialId of trialIds) {
      totalTrialsInCorpus++;
      const inPath = join(inDir, `${trialId}.json`);
      const specPath = join(specDir, `${trialId}.json`);
      const input = existsSync(inPath) ? (JSON.parse(readFileSync(inPath, "utf8")) as Input) : undefined;
      const specFile = existsSync(specPath) ? (JSON.parse(readFileSync(specPath, "utf8")) as SpecFile) : undefined;
      const trialValues = itemsByTrial.get(trialId) ?? [];

      const held = collectHeldPaperPreviewValues(trialValues, grades, rejectedInAnyAudit, specFile, input);
      totalExcludedP1 += held.excludedP1;
      totalExcludedUngraded += held.excludedUngraded;
      if (held.items.length > 0) {
        heldByTrial[trialId] = held.items;
        totalHeldValues += held.items.length;
      }

      const meta = trialsById.get(trialId);
      const cancers = meta?.cancers ?? [];
      for (const c of cancers) usedCancers.add(c);
      const pmid = input?.paper?.pmid;

      if (!specFile) {
        noSpecCount++;
        const nct = input?.registry?.nct || meta?.nct;
        const label = input?.name || meta?.name || trialId;
        entries.push({
          id: trialId,
          ...(nct ? { nct } : {}),
          ...(pmid ? { pmid } : {}),
          label,
          name: meta?.name || label,
          cancers,
          ...(meta?.phase ? { phase: meta.phase } : {}),
          ...(meta?.status ? { status: meta.status } : {}),
          ak: "",
          gs: "",
          w: wave,
          ss: "no-spec",
          cv: 0,
          mv: 0,
          ...(held.items.length > 0 ? { hv: held.items.length } : {}),
        });
        continue;
      }

      const res = buildTrialSpecRow(trialId, wave, specFile, trialValues, grades, {
        rejectedInAnyAudit,
        input,
      });

      if (res.status === "skipped") {
        if (res.reason === "no-spec") noSpecCount++;
        else unlandableCount++;
        const nct = specFile.spec?.nctId || input?.registry?.nct || meta?.nct;
        const label = specFile.spec?.studyLabel || input?.name || meta?.name || trialId;
        entries.push({
          id: trialId,
          ...(nct ? { nct } : {}),
          ...(pmid ? { pmid } : {}),
          label,
          name: meta?.name || label,
          cancers,
          ...(meta?.phase ? { phase: meta.phase } : {}),
          ...(meta?.status ? { status: meta.status } : {}),
          ak: specFile.spec?.authorityKind ?? "",
          gs: specFile.spec?.gateStrength ?? "",
          w: wave,
          ss: res.reason,
          cv: 0,
          mv: 0,
          ...(held.items.length > 0 ? { hv: held.items.length } : {}),
        });
        continue;
      }

      releasableCount++;
      const { payload } = res;
      const s = payload.spec;
      const passageTopics = payload.passages?.length
        ? ([...new Set(payload.passages.map(p => p.topic))].sort() as PassageTopic[])
        : undefined;
      const withheldDims = collectWithheldDimensions(trialValues, grades, passageTopics ?? []);
      const biomarkers = s.biomarkerGates?.length
        ? (s.biomarkerGates.map(b => [b.marker, b.requirement]) as [string, string][])
        : undefined;
      const stages = s.diseaseGates?.stageAtEntry?.stages?.length ? s.diseaseGates.stageAtEntry.stages : undefined;
      const operability =
        s.diseaseGates?.operability?.requirement === "unresectable" ||
        s.diseaseGates?.operability?.requirement === "operable-or-unresectable"
          ? s.diseaseGates.operability.requirement
          : undefined;
      const gateCondition = payload.gate?.reversalTriggers?.[0]?.condition;
      const gatePath = gateCondition?.kind === "protocol" ? gateCondition.path : undefined;
      const gateClaims = payload.gate?.claimIds?.length;

      entries.push({
        id: payload.trialId,
        ...(payload.nctId ? { nct: payload.nctId } : {}),
        ...(pmid ? { pmid } : {}),
        label: payload.studyLabel,
        name: meta?.name || payload.studyLabel,
        cancers,
        ...(meta?.phase ? { phase: meta.phase } : {}),
        ...(meta?.status ? { status: meta.status } : {}),
        ak: s.authorityKind ?? "",
        gs: s.gateStrength,
        w: payload.wave,
        ...(s.fitness?.ageMin !== undefined ? { amin: s.fitness.ageMin } : {}),
        ...(s.fitness?.ageMax !== undefined ? { amax: s.fitness.ageMax } : {}),
        ...(s.fitness?.ecogMax !== undefined ? { ecog: s.fitness.ecogMax } : {}),
        ...(s.fitness?.kpsMin !== undefined ? { kps: s.fitness.kpsMin } : {}),
        ...(s.renal?.minCrCl !== undefined ? { crcl: s.renal.minCrCl } : {}),
        ...(s.renal?.exclusive ? { crclEx: 1 as const } : {}),
        ...(s.cardiac?.lvefMin !== undefined ? { lvef: s.cardiac.lvefMin } : {}),
        ...(s.cardiac?.lvefExclusive ? { lvefEx: 1 as const } : {}),
        ...(s.hepatic?.childPugh ? { cp: s.hepatic.childPugh } : {}),
        ...(s.pulmonary?.priorIldPneumonitis ? { ild: s.pulmonary.priorIldPneumonitis } : {}),
        ...(s.cns?.policy ? { cns: s.cns.policy } : {}),
        ...(s.cns?.leptomeningeal ? { lepto: s.cns.leptomeningeal } : {}),
        ...(operability ? { op: operability } : {}),
        ...(stages ? { st: stages } : {}),
        ...(biomarkers ? { bm: biomarkers } : {}),
        ...(passageTopics ? { pt: passageTopics } : {}),
        ...(withheldDims.length ? { wh: withheldDims } : {}),
        cv: payload.summary.codeCopied,
        mv: payload.summary.registryModel,
        ...(held.items.length > 0 ? { hv: held.items.length } : {}),
        ...(payload.gate ? { hg: 1 as const } : {}),
        ...(gatePath ? { gatePath } : {}),
        ...(gateClaims ? { gateClaims } : {}),
      });
    }
  }

  entries.sort((a, b) => a.label.localeCompare(b.label) || a.id.localeCompare(b.id));

  const cancerLabels: Record<string, string> = {};
  for (const c of [...usedCancers].sort()) {
    cancerLabels[c] = allCancerLabels.get(c) ?? c;
  }

  const generatedAt = opts.generatedAt ?? new Date().toISOString().slice(0, 10);
  const heldPaperTrialCount = Object.keys(heldByTrial).length;

  return {
    index: {
      version: 1,
      generatedAt,
      totalTrialsInCorpus,
      releasableCount,
      noSpecCount,
      unlandableCount,
      heldPaperValueCount: totalHeldValues,
      heldPaperTrialCount,
      cancerLabels,
      entries,
    },
    heldPaper: {
      version: 1,
      generatedAt,
      totalValues: totalHeldValues,
      excludedP1Count: totalExcludedP1,
      excludedUngradedCount: totalExcludedUngraded,
      trialCount: heldPaperTrialCount,
      byTrial: heldByTrial,
    },
  };
}

function main() {
  const wavesDir = resolve(arg("waves", join(homedir(), "onco-evals/trial-specs/waves")));
  const outPath = resolve(arg("out", "packages/convex-explorer/public/data/trial-specs-index.json"));
  const heldOutPath = resolve(arg("held-out", "packages/convex-explorer/public/data/trial-specs-held-paper.json"));
  const editionDirArg = arg("edition-dir", "");
  const { index, heldPaper } = buildTrialSpecsIndex({
    wavesDir,
    editionDir: editionDirArg ? resolve(editionDirArg) : undefined,
  });

  const indexJson = JSON.stringify(index);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, indexJson);

  const heldJson = JSON.stringify(heldPaper);
  mkdirSync(dirname(heldOutPath), { recursive: true });
  writeFileSync(heldOutPath, heldJson);

  console.log({
    outPath,
    totalTrialsInCorpus: index.totalTrialsInCorpus,
    entriesCount: index.entries.length,
    releasableCount: index.releasableCount,
    noSpecCount: index.noSpecCount,
    unlandableCount: index.unlandableCount,
    indexRawMB: (indexJson.length / 1024 / 1024).toFixed(2),
    indexGzipKB: (gzipSync(indexJson).length / 1024).toFixed(1),
    heldOutPath,
    heldValues: heldPaper.totalValues,
    heldTrials: heldPaper.trialCount,
    heldExcludedP1: heldPaper.excludedP1Count,
    heldExcludedUngraded: heldPaper.excludedUngradedCount,
    heldRawKB: (heldJson.length / 1024).toFixed(1),
    heldGzipKB: (gzipSync(heldJson).length / 1024).toFixed(1),
  });
}

if (process.argv[1]?.endsWith("build-index.ts")) main();
