/**
 * CI ratchet enforcing that no corpus trial summary (`trial.result`) quotes a figure from an earlier
 * data cut once a newer head cut supersedes it in the argument graph.
 *
 *   npx tsx scripts/reasoning/check-freshness-ratchet.ts [--json]
 *
 * Exits 0 iff `stale === 0 && mixed === 0`; exits 1 naming every offending trial id, its status,
 * each stale figure, the superseded cut it came from, and the latest head cut that replaced it.
 */
import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import type { ArgumentGraph } from "@/lib/reasoning/argument";
import {
  auditTrialProseAlignment,
  type OutcomeCorpus,
  type ProseAlignment,
} from "@/lib/reasoning/trial-outcomes";

export type FreshnessRatchetReport = {
  ok: boolean;
  total: number;
  aligned: number;
  stale: number;
  mixed: number;
  noProse: number;
  violations: ProseAlignment[];
};

export function evaluateFreshnessAlignment(rows: readonly ProseAlignment[]): FreshnessRatchetReport {
  let aligned = 0;
  let stale = 0;
  let mixed = 0;
  let noProse = 0;
  const violations: ProseAlignment[] = [];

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
): FreshnessRatchetReport {
  return evaluateFreshnessAlignment(auditTrialProseAlignment(g, corpus));
}

export function formatFreshnessRatchetReport(report: FreshnessRatchetReport): string {
  const noProseNote = report.noProse > 0 ? ` (${report.noProse} no-prose)` : "";
  if (report.ok) {
    return `Trial freshness ratchet ok: ${report.aligned}/${report.total} aligned, ${report.stale} stale, ${report.mixed} mixed${noProseNote}`;
  }
  const lines = [
    `Trial freshness ratchet FAILED: ${report.aligned}/${report.total} aligned, ${report.stale} stale, ${report.mixed} mixed${noProseNote}`,
  ];
  for (const v of report.violations) {
    const figures = v.staleFigures
      .map((sf) => {
        const headFigure = v.heads.find((h) => h.resultId === sf.head)?.figure;
        const yr = sf.year ? ` (${sf.year})` : "";
        return `${sf.figure} from ${sf.resultId}${yr} -> latest ${sf.head}${headFigure ? ` [${headFigure}]` : ""}`;
      })
      .join("; ");
    lines.push(`  [${v.status.toUpperCase()}] ${v.trial}: ${figures || v.detail}`);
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
  const report = runFreshnessRatchet();
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(report, null, 2));
  } else if (report.ok) {
    console.log(formatFreshnessRatchetReport(report));
  } else {
    console.error(formatFreshnessRatchetReport(report));
  }
  process.exit(report.ok ? 0 : 1);
}
