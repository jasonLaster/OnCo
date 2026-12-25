import { OpsWorkstreamsPage } from "./ops/OpsWorkstreamsPage";
import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { OverviewData } from "./api";
import { count } from "./format";
import { Ingest, type IngestSummary } from "./Ingest";
import { OpsComputePage } from "./ops/OpsComputePage";
import { OpsCoveragePage } from "./ops/OpsCoveragePage";
import { OpsFeedbackPage } from "./ops/OpsFeedbackPage";
import {
  computePeriods,
  type ConvexSpend,
  corpusIntegritySummary,
  formatCurveValue,
  formatTokens,
  HOUR_MS,
  parseWindowDays,
  pct,
  resolveOpsSection,
  usd,
  usdSmall,
  type CurvesData,
  type OpsSection,
  type SummaryData,
} from "./ops/opsModel";
import { OpsOverviewPage } from "./ops/OpsOverviewPage";
import { OpsQualityPage } from "./ops/OpsQualityPage";
import { OpsSchemaPage } from "./ops/OpsSchemaPage";
import { OpsShell } from "./ops/OpsShell";
import { OpsTokensPage } from "./ops/OpsTokensPage";

const dashboard = makeFunctionReference<"query", { curves: boolean; refreshHour: number }, CurvesData>("ops:dashboard");
const summaryDashboard = makeFunctionReference<"query", { days: number }, SummaryData>("ops:dashboard");
const convexDashboard = makeFunctionReference<"query", Record<string, never>, ConvexSpend>("opsConvex:dashboard");
const ingestSummaryQuery = makeFunctionReference<"query", Record<string, never>, IngestSummary | null>("ingestQueue:summary");

function sectionHeadline(
  section: OpsSection,
  ctx: {
    curves?: CurvesData;
    summary?: SummaryData;
    overview?: OverviewData;
    regressedCount?: number;
    openFeedback?: number;
    convex?: ConvexSpend;
  },
): string | undefined {
  const { curves, summary, overview, regressedCount = 0, openFeedback = 0, convex } = ctx;
  const corpus = corpusIntegritySummary(overview);
  if (section === "overview" && (curves || summary)) {
    const parts: string[] = [];
    if (regressedCount > 0) parts.push(`${regressedCount} hourly ${regressedCount === 1 ? "regression" : "regressions"}`);
    if (openFeedback > 0) parts.push(`${count(openFeedback)} open feedback ${openFeedback === 1 ? "item" : "items"}`);
    if (convex?.overPace) parts.unshift("Convex spend over pace");
    if (parts.length) return `${parts.join(" and ")} ${parts.length === 1 && convex?.overPace ? "needs" : "need"} attention.`;
    return "Operations are under cap with no active regressions.";
  }
  if (section === "compute" && curves) {
    const today = computePeriods(curves).days.at(-1)?.point?.estUsd;
    const cap = curves.budget.modalDailyUsd;
    if (regressedCount > 0)
      return `${formatCurveValue(today, "$")} spent today; ${regressedCount} compute ${regressedCount === 1 ? "metric" : "metrics"} regressed.`;
    return today != null
      ? `${usd(today)} spent today against the ${usd(cap, 0)} daily cap.`
      : `Daily Modal budget cap is ${usd(cap, 0)}.`;
  }
  if (section === "tokens" && summary) {
    return `${formatTokens(summary.yield.tokensPerVerifiedResult)} tokens and ${usdSmall(summary.yield.costPerVerifiedResultUsd)} Modal spend per verified result.`;
  }
  if (section === "feedback" && summary) {
    const ip = summary.feedback.byStatus.in_progress ?? 0;
    return openFeedback > 0
      ? `${count(openFeedback)} open ${openFeedback === 1 ? "item" : "items"} to triage${ip ? `, ${count(ip)} in progress` : ""}.`
      : `Nothing open to triage${ip ? `; ${count(ip)} in progress` : ""}.`;
  }
  if (section === "schema" && corpus) {
    return `Edition #${corpus.tip.published ?? "?"} holds ${count(corpus.stats.totalEntities)} entities and ${count(corpus.stats.totalEvidenceRows)} evidence rows.`;
  }
  if (section === "quality" && corpus) {
    return `${count(corpus.stats.totalConflicts)} source conflicts and ${count(corpus.stats.totalOpenDefeaters ?? 0)} open defeaters across ${count(corpus.stats.totalSlices)} slices.`;
  }
  if (section === "coverage" && corpus) {
    return `${pct(corpus.fullTextPct, 1)} of papers have full-text results; ${count(corpus.slicesWithDecisions)} of ${count(corpus.stats.totalSlices)} slices have decision models.`;
  }
  return undefined;
}

export default function Ops({
  id = "",
  params,
  overview,
  standalone = false,
}: {
  id?: string;
  params?: URLSearchParams;
  overview?: OverviewData;
  standalone?: boolean;
} = {}) {
  const section = resolveOpsSection(id);
  const days = parseWindowDays(params?.get("days") ?? null);

  // Recheck freshness during quiet hours. Retain the last reading across subscriptions.
  const interval = HOUR_MS / 12;
  const [previous, setPrevious] = useState<CurvesData>();
  const [refreshHour, setHour] = useState(() => Math.floor(Date.now() / interval));
  useEffect(() => {
    const timer = setTimeout(() => setHour(Math.floor(Date.now() / interval)), interval - (Date.now() % interval) + 1000);
    return () => clearTimeout(timer);
  }, [refreshHour]);

  const liveCurves = useQuery(dashboard, { curves: true, refreshHour });
  useEffect(() => {
    if (liveCurves) setPrevious(liveCurves);
  }, [liveCurves]);
  const curves = liveCurves ?? previous;

  const needsSummary =
    section === "overview" ||
    section === "compute" ||
    section === "tokens" ||
    section === "feedback" ||
    section === "quality";
  const summary = useQuery(summaryDashboard, needsSummary ? { days } : "skip");
  const convex = useQuery(convexDashboard, section === "overview" || section === "compute" ? {} : "skip");

  const needsIngestSummary = section === "overview" || section === "quality" || section === "coverage";
  const ingestSummary = useQuery(ingestSummaryQuery, needsIngestSummary ? {} : "skip");

  const regressedCount = curves?.check.filter(c => c.status === "regressed").length;
  const openFeedback = summary?.feedback.open ?? curves?.feedback.open;
  const headline = sectionHeadline(section, { curves, summary, overview, regressedCount, openFeedback, convex });

  return (
    <OpsShell
      section={section}
      headline={headline}
      curves={section === "workstreams" ? undefined : curves}
      openFeedback={openFeedback}
      regressedCount={regressedCount}
      standalone={standalone}
    >
      {section === "overview" && (
        <OpsOverviewPage curves={curves} summary={summary} ingestSummary={ingestSummary} overview={overview} convex={convex} />
      )}
      {section === "compute" && <OpsComputePage curves={curves} summary={summary} days={days} convex={convex} />}
      {section === "tokens" && <OpsTokensPage curves={curves} summary={summary} days={days} />}
      {section === "feedback" && <OpsFeedbackPage summary={summary} params={params} />}
      {section === "ingest" && <Ingest params={params} embedded />}
      {section === "workstreams" && <OpsWorkstreamsPage />}
      {section === "schema" && <OpsSchemaPage overview={overview} />}
      {section === "quality" && (
        <OpsQualityPage curves={curves} summary={summary} ingestSummary={ingestSummary} overview={overview} />
      )}
      {section === "coverage" && <OpsCoveragePage ingestSummary={ingestSummary} overview={overview} />}
    </OpsShell>
  );
}
