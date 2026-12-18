/**
 * Read-only supplement for ops.py snapshot. Run from the repository root.
 * Only the fields selected below may cross the public boundary. In particular,
 * waveReview also returns branch-derived feedback and the evals return answers.
 */
import { startMeasurement } from "./evals/capture";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import policy from "../packages/convex-mirror/convex/opsPrivacy.json";
import type { EvalRow, Learning, SinkTrend } from "../src/lib/ops-dashboard";
import { check, poolMetrics, SINKS } from "./reasoning/eval-efficiency";
import type { ConsistencyReport } from "./reasoning/eval-corpus-consistency";
import type { GoldReport } from "./reasoning/eval-extraction-gold";
import type { ProbeFile, summarizeProbes } from "./reasoning/eval-observational-ask";
import type { Floors, summarizeProbes as clinicalSummary } from "./reasoning/eval-clinical-ask";
import { readLedger, type LedgerEvent } from "./reasoning/ingestion-ledger";
import { readTraces, waveReview } from "./reasoning/wave-review";

const read = (path: string) => existsSync(path) ? readFileSync(path, "utf8") : "";
const waveName = (id: string) => /^(?:\d{4}-\d{2}-)?w\d{1,4}(?:-pilot)?$/.test(id) ? id : null;

export function poolHistory(events: LedgerEvent[], traces: ReturnType<typeof readTraces>) {
  const empty = { effortBreakdown: [], sinkTrends: [] };
  let review;
  try {
    // All waves for effort (older settings have since stopped running).
    review = waveReview(events, { last: Number.MAX_SAFE_INTEGER }, traces);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("No unique recorded wave")) return empty;
    throw error;
  }
  const effortBreakdown = review.bySetting.map(row => {
    const [model, effort] = row.setting.split("/");
    const mixed = row.setting.includes("+");
    const { pools, verifiedPools, verifiedResults, verifiedPerPool, uncachedPerVerified, cachedPerVerified,
      outputPerVerified, pricedPools, modalUsdPerVerified, assessed, passed, firstBatchPct } = row;
    return {
      model: mixed ? "mixed" : policy.model.includes(model) ? model : "unknown",
      reasoningEffort: mixed ? "mixed" : ["minimal", "low", "medium", "high", "xhigh"].includes(effort) ? effort : "unknown",
      pools, verifiedPools, verifiedResults, verifiedPerPool, uncachedPerVerified, cachedPerVerified,
      outputPerVerified, pricedPools, modalUsdPerVerified, assessed, passed, firstBatchPct,
    };
  }).sort((a, b) => b.pools - a.pools);
  const sinkTrends: SinkTrend[] = [];
  for (const row of review.waves.slice(-10)) {
    const wave = waveName(row.wave);
    if (!wave) continue;
    const { pools, sinkPools, verifiedResults, uncachedPerVerified, pricedPools, modalUsdPerVerified } = row;
    // waveReview averages reported profiles equally. Small omitted shares
    // and rounding belong to the remainder. An absent profile is not zero.
    const [readFile, digest, poolKit] = SINKS.map(name => row.sinks.find(s => s.sink === name)?.pct ?? 0);
    const other = Math.round((100 - readFile - digest - poolKit) * 10) / 10;
    const shares = sinkPools && [readFile, digest, poolKit, other].every(n => n >= 0 && n <= 100)
      ? { readFile, digest, poolKit, other } : null;
    sinkTrends.push({ wave, pools, sinkPools, verifiedResults, uncachedPerVerified, pricedPools, modalUsdPerVerified, shares });
  }
  return { effortBreakdown, sinkTrends };
}

export function rankedGaps(markdown: string) {
  const table = markdown.split(/^## Gaps, ranked.*$/m)[1]?.split(/^## /m)[0];
  const ranks = table?.match(/^\|\s*\d+\s*\|/gm);
  return ranks?.length ?? null;
}

// Run each scorer in isolation so its corpus and indexes can be freed immediately.
// Do not use --check here. A below-floor score is a result we need to publish.
function score<T>(suite: string): T | null {
  try {
    return JSON.parse(execFileSync(process.execPath, ["--import", "tsx", `scripts/reasoning/eval-${suite}.ts`, "--json"],
      { encoding: "utf8", timeout: 180_000, maxBuffer: 8 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] }));
  } catch {
    console.error(`No measurement for ${suite}`);
    return null;
  }
}

type AskReport = { summary: ReturnType<typeof summarizeProbes>; floors: ProbeFile["floors"] };
type ClinicalReport = { summary: ReturnType<typeof clinicalSummary>; floors: Floors; belowFloor: string[] };
function askRow(suite: string, measure: string, report: ClinicalReport | null): EvalRow {
  const limits = report?.floors, summary = report?.summary;
  return {
    suite, measure,
    floor: limits && summary ? `${limits.passed} of ${summary.probes} questions, ${limits.retrieved} found, ${limits.figuresStated} with all figures, `
      + `${limits.trapsAvoided} without a flagged error, ${limits.caveatsStated} ${limits.caveatsStated === 1 ? "caveat" : "caveats"}` : null,
    measured: summary ? `${summary.passed} of ${summary.probes} passed, ${summary.retrieved} found, ${summary.figuresStated} with all figures, `
      + `${summary.trapsAvoided} of ${summary.trapsChecked} without a flagged error, ${summary.caveatsStated} of ${summary.caveatsRequired} caveats stated` : null,
    status: !report ? "unavailable" : report.belowFloor.length ? "baseline gap" : "passing",
  };
}

export function scoreboard(events: LedgerEvent[], gold: GoldReport | null, ask: AskReport | null,
  consistency: ConsistencyReport | null = null, clinical: ClinicalReport | null = null,
  safety: ClinicalReport | null = null, holdout: ClinicalReport | null = null,
  efficiency = check(poolMetrics(events))): Learning["evalScoreboard"] {
  const gapCount = rankedGaps(read("docs/evals/EVAL-COVERAGE-MAP.md"));
  const wave = efficiency.wave && waveName(efficiency.wave);
  const compared = wave && efficiency.findings.length;
  const t = gold?.totals, a = ask?.summary, c = consistency?.counts;
  const suites: EvalRow[] = [
    {
      suite: "Extraction gold", measure: "Endpoint recall, figures, conflicts and sources",
      floor: gold ? `${gold.floors.composite} composite, at most ${gold.floors.silentArmSwaps} silent arm swaps` : null,
      measured: t ? `${t.composite} composite, ${t.silentArmSwaps} silent swaps, ${t.primaryMatched} of ${t.primary} primary endpoints` : null,
      status: !gold ? "unavailable" : gold.belowFloor.length ? "baseline gap" : "passing",
    },
    {
      suite: "Corpus consistency", measure: "Trial figures, abstract caveats and source conflicts",
      floor: consistency ? "No new differences, stale caveats or missing notices, with coverage preserved" : null,
      measured: c ? `${c.fields} figures checked, ${c.differences} ${c.differences === 1 ? "mismatch" : "mismatches"}, ${c.stale} stale caveats, ${c.unreferenced} missing notices for ${c.conflictPmids} papers` : null,
      status: !consistency ? "unavailable" : consistency.belowFloor.length ? "baseline gap" : "passing",
    },
    {
      suite: "Observational Ask", measure: "Paper, figures and caveats in the answer",
      floor: ask ? `${ask.floors.passed} of ${ask.summary.probes} questions` : null,
      measured: a ? `${a.passed} of ${a.probes} passed, ${a.retrieved} papers found, ${a.caveatsStated} of ${a.caveatsRequired} caveats stated` : null,
      status: !ask ? "unavailable" : ask.summary.passed < ask.floors.passed ? "baseline gap" : "passing",
    },
    askRow("Clinical trial Ask", "Trial or paper found, figures, correct groups and caveats", clinical),
    // The public privacy filter rejects ampersands.
    askRow("Safety and toxicity Ask", "Safety figures, treatment groups and caveats", safety),
    askRow("Held out Ask", "New questions on trials, side effects and population studies", holdout),
    {
      suite: "Worker efficiency", measure: "Tokens, first pass, batches, failed commands and file reads",
      floor: compared ? "No regressions against earlier waves at the same setting" : null,
      measured: compared ? `${wave}, ${efficiency.regressions.length} regressions in ${efficiency.findings.length} comparisons` : null,
      status: !compared ? "unavailable" : efficiency.regressions.length ? "baseline gap" : "passing",
    },
  ];
  // These assertions specify required scores, not actual runs. Only extract
  // numeric literals from the named expectations. Never export source text.
  for (const [id, suite, measure] of [
    ["real-world", "Breast cancer reasoning", "Decisions, claims, sources and Ask"],
    ["real-world-multicancer", "Multi-cancer reasoning", "Clinical questions across cancers"],
    ["v18", "Clinical safety v18", "Repeat treatment, other medicines and supporting evidence"],
  ]) {
    const source = read(`src/lib/reasoning/eval-${id}.test.ts`);
    const score = /expect\(report\.score\)\.toBeGreaterThanOrEqual\((\d+(?:\.\d+)?)\)/.exec(source)?.[1];
    const passed = /expect\(report\.passed\)\.toBe\((\d+)\)/.exec(source)?.[1];
    const total = /expect\(report\.total\)\.toBe\((\d+)\)/.exec(source)?.[1];
    const floor = score ? `${score} mean score` : passed && total ? `${passed} of ${total} probes` : null;
    suites.push({ suite, measure, floor, measured: null, status: floor ? "ratcheted" : "unavailable" });
  }
  return { gapCount, suites };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const events = readLedger();
  const record = startMeasurement("efficiency", "Ops snapshot");
  const efficiency = check(poolMetrics(events));
  void record({ check: efficiency });
  const data: Learning = {
    ...poolHistory(events, readTraces()),
    evalScoreboard: scoreboard(events, score<GoldReport>("extraction-gold"), score<AskReport>("observational-ask"),
      score<ConsistencyReport>("corpus-consistency"), score<ClinicalReport>("clinical-ask"), score<ClinicalReport>("safety-ask"),
      score<ClinicalReport>("ask-holdout"), efficiency),
  };
  console.log(JSON.stringify(data));
}
