/**
 * Always report all fields and cohorts. By default retain the original root headline/result
 * gate. --strict-all-fields makes every stale or mixed field blocking, including landmark changes.
 *
 *   npx tsx scripts/reasoning/check-freshness-ratchet.ts [--json] [--strict-all-fields]
 */
import { recordEval } from "../evals/capture";
import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import type { ArgumentGraph } from "@/lib/reasoning/argument";
import {
  auditTrialProseAlignment, PROSE_FIELDS,
  type OutcomeCorpus,
  type ProseAlignment,
} from "@/lib/reasoning/trial-outcomes";

// Old callers construct result-only rows without population or field metadata.
type Row = Omit<ProseAlignment, "field" | "heads" | "staleFigures"> & {
  field?: ProseAlignment["field"];
  heads: (Omit<ProseAlignment["heads"][number], "headline" | "scope"> & { scope?: string })[];
  staleFigures: (Omit<ProseAlignment["staleFigures"][number], "field"> & { field?: string })[];
};

type Counts = {
  ok: boolean;
  total: number;
  aligned: number;
  stale: number;
  mixed: number;
  noProse: number;
};

export type FreshnessRatchetReport = Counts & {
  violations: Row[];
  expanded?: Counts & {
    violations: Row[];
    strict: boolean;
    rootHeads: number;
    subCohortHeads: number;
    byField: Record<string, Counts>;
  };
};

export function evaluateFreshnessAlignment(rows: readonly Row[]): FreshnessRatchetReport {
  let aligned = 0;
  let stale = 0;
  let mixed = 0;
  let noProse = 0;
  const violations: Row[] = [];

  for (const row of rows) {
    if (row.status === "aligned") aligned++;
    else if (row.status === "no-prose") noProse++;
    else if (row.status === "stale") {
      stale++;
      violations.push(row);
    } else if (row.status === "mixed") {
      mixed++;
      violations.push(row);
    }
  }

  return {
    ok: stale === 0 && mixed === 0,
    total: rows.length,
    aligned,
    stale,
    mixed,
    noProse,
    violations,
  };
}

export function runFreshnessRatchet(
  g: ArgumentGraph = argumentGraph(),
  corpus: OutcomeCorpus = graph() as unknown as OutcomeCorpus,
  strict = false,
): FreshnessRatchetReport {
  const rows = auditTrialProseAlignment(g, corpus);
  const results = rows.filter(r => r.field === "result");
  const heads = results.flatMap(r => r.heads);
  const all = evaluateFreshnessAlignment(rows);
  const byField = Object.fromEntries(PROSE_FIELDS.map(field => {
    const { ok, total, aligned, stale, mixed, noProse } = evaluateFreshnessAlignment(rows.filter(r => r.field === field));
    return [field, { ok, total, aligned, stale, mixed, noProse }];
  }));
  return {
    ...(strict ? all : evaluateFreshnessAlignment(auditTrialProseAlignment(g, corpus, true))),
    expanded: { ...all, strict, byField, rootHeads: heads.filter(h => h.scope === "root").length,
      subCohortHeads: heads.filter(h => h.scope === "sub-cohort").length },
  };
}

export function formatFreshnessRatchetReport(report: FreshnessRatchetReport): string {
  const noProseNote = report.noProse > 0 ? ` (${report.noProse} no-prose)` : "";
  const lines = [
    `Trial freshness ratchet ${report.ok ? "ok" : "FAILED"}: ${report.aligned}/${report.total} aligned, ${report.stale} stale, ${report.mixed} mixed${noProseNote}`,
  ];
  const all = report.expanded;
  if (all) {
    lines.push(`Expanded audit (${all.strict ? "strict" : "advisory; gate above covers root headlines in result"}): ${all.rootHeads} root heads, ${all.subCohortHeads} sub-cohort heads`);
    lines.push(`All fields: ${all.aligned}/${all.total} aligned, ${all.stale} stale, ${all.mixed} mixed, ${all.noProse} no-prose`);
    for (const [field, f] of Object.entries(all.byField)) {
      lines.push(`  ${field}: ${f.aligned}/${f.total} aligned, ${f.stale} stale, ${f.mixed} mixed, ${f.noProse} no-prose`);
    }
  }
  for (const v of (all ?? report).violations) {
    const figures = v.staleFigures
      .map((sf) => {
        const head = v.heads.find(h => h.resultId === sf.head);
        const headFigure = head?.figure;
        const yr = sf.year ? ` (${sf.year})` : "";
        return `${sf.figure} from ${sf.resultId}${yr} -> latest ${sf.head}${headFigure ? ` [${headFigure}]` : ""}${head?.scope ? ` (${head.scope})` : ""}${sf.acrossLandmark ? " [different landmark]" : ""}`;
      })
      .join("; ");
    lines.push(`  [${v.status.toUpperCase()}] ${v.trial}${v.field ? "." + v.field : ""}: ${figures || v.detail}`);
    if (v.prose) {
      lines.push(`    prose: ${v.prose}`);
    }
  }
  return lines.join("\n");
}

function isCliEntrypoint(metaUrl: string): boolean {
  const arg1 = process.argv[1];
  if (!arg1) return false;
  try {
    return realpathSync(resolve(arg1)) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return metaUrl === pathToFileURL(resolve(arg1)).href;
  }
}

if (isCliEntrypoint(import.meta.url)) {
  const report = runFreshnessRatchet(undefined, undefined, process.argv.includes("--strict-all-fields"));
  recordEval(report);
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(report, null, 2));
  } else if (report.ok) {
    console.log(formatFreshnessRatchetReport(report));
  } else {
    console.error(formatFreshnessRatchetReport(report));
  }
  process.exitCode = report.ok ? 0 : 1;
}
