/**
 * Build a compact, static derived index of audited, releasable trial protocol specs for the OnCo Explorer (`/trials`).
 *
 * Uses the exact same release rules as `scripts/trial-specs/export.ts` (`buildTrialSpecRow`):
 *   - Never leaks held paper-quoted model values, P1-rejected values, or withheld class verdicts.
 *   - Records which filterable dimensions were withheld per trial (either a held paper-quoted model value
 *     or a withheld/omitted registry passage) so narrowing filters in the Explorer never silently hide a trial
 *     whose value was withheld.
 *
 * Usage:
 *   node_modules/.bin/tsx scripts/trial-specs/build-index.ts \
 *     --waves ~/onco-evals/trial-specs/waves \
 *     --out packages/convex-explorer/public/data/trial-specs-index.json \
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

export type TrialSpecIndexEntry = {
  id: string;
  nct?: string;
  label: string;
  name: string;
  cancers: string[];
  phase?: string;
  status?: string;
  ak: string;
  gs: string;
  w: string;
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
  hv?: number;
  hg?: 1;
};

export type TrialSpecIndexPayload = {
  version: 1;
  generatedAt: string;
  totalTrialsInCorpus: number;
  releasableCount: number;
  noSpecCount: number;
  unlandableCount: number;
  cancerLabels: Record<string, string>;
  entries: TrialSpecIndexEntry[];
};

export type TrialEntityMeta = {
  id: string;
  name?: string;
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

function loadEntityMeta(editionDir?: string): {
  trialsById: Map<string, TrialEntityMeta>;
  cancerLabels: Map<string, string>;
} {
  let entities: { id: string; kind: string; name?: string; cancers?: string[]; phase?: string; status?: string }[] = [];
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
}): TrialSpecIndexPayload {
  const waveNames = readdirSync(opts.wavesDir)
    .filter(d => /^wave\d+$/.test(d))
    .sort();
  const rejectedInAnyAudit = collectRejectedAcrossAudits(opts.auditRoots ?? [resolve(opts.wavesDir, "..")]);
  const { trialsById, cancerLabels: allCancerLabels } = loadEntityMeta(opts.editionDir);

  let totalTrialsInCorpus = 0;
  let noSpecCount = 0;
  let unlandableCount = 0;
  const entries: TrialSpecIndexEntry[] = [];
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
      if (!existsSync(specPath)) {
        noSpecCount++;
        continue;
      }
      const specFile = JSON.parse(readFileSync(specPath, "utf8")) as SpecFile;
      const trialValues = itemsByTrial.get(trialId) ?? [];
      const res = buildTrialSpecRow(trialId, wave, specFile, trialValues, grades, {
        rejectedInAnyAudit,
        input,
      });

      if (res.status === "skipped") {
        if (res.reason === "no-spec") noSpecCount++;
        else unlandableCount++;
        continue;
      }

      const { payload } = res;
      const s = payload.spec;
      const meta = trialsById.get(payload.trialId);
      const cancers = meta?.cancers ?? [];
      for (const c of cancers) usedCancers.add(c);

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

      const entry: TrialSpecIndexEntry = {
        id: payload.trialId,
        ...(payload.nctId ? { nct: payload.nctId } : {}),
        label: payload.studyLabel,
        name: meta?.name || payload.studyLabel,
        cancers,
        ...(meta?.phase ? { phase: meta.phase } : {}),
        ...(meta?.status ? { status: meta.status } : {}),
        ak: s.authorityKind,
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
        ...(payload.summary.heldPaperModel > 0 ? { hv: payload.summary.heldPaperModel } : {}),
        ...(payload.gate ? { hg: 1 as const } : {}),
      };
      entries.push(entry);
    }
  }

  entries.sort((a, b) => a.label.localeCompare(b.label) || a.id.localeCompare(b.id));

  const cancerLabels: Record<string, string> = {};
  for (const c of [...usedCancers].sort()) {
    cancerLabels[c] = allCancerLabels.get(c) ?? c;
  }

  return {
    version: 1,
    generatedAt: opts.generatedAt ?? new Date().toISOString().slice(0, 10),
    totalTrialsInCorpus,
    releasableCount: entries.length,
    noSpecCount,
    unlandableCount,
    cancerLabels,
    entries,
  };
}

function main() {
  const wavesDir = resolve(arg("waves", join(homedir(), "onco-evals/trial-specs/waves")));
  const outPath = resolve(arg("out", "packages/convex-explorer/public/data/trial-specs-index.json"));
  const editionDirArg = arg("edition-dir", "");
  const index = buildTrialSpecsIndex({
    wavesDir,
    editionDir: editionDirArg ? resolve(editionDirArg) : undefined,
  });
  const json = JSON.stringify(index);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, json);
  const gzBytes = gzipSync(json).length;
  console.log({
    outPath,
    totalTrialsInCorpus: index.totalTrialsInCorpus,
    releasableCount: index.releasableCount,
    noSpecCount: index.noSpecCount,
    unlandableCount: index.unlandableCount,
    cancers: Object.keys(index.cancerLabels).length,
    rawBytes: json.length,
    rawMB: (json.length / 1024 / 1024).toFixed(2),
    gzipBytes: gzBytes,
    gzipKB: (gzBytes / 1024).toFixed(1),
  });
}

if (process.argv[1]?.endsWith("build-index.ts")) main();
