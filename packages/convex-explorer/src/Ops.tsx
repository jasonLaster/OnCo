import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { OverviewData } from "./api";
import { Ingest, type IngestSummary } from "./Ingest";
import { OpsComputePage } from "./ops/OpsComputePage";
import { OpsCoveragePage } from "./ops/OpsCoveragePage";
import { OpsFeedbackPage } from "./ops/OpsFeedbackPage";
import {
  computePeriods,
  CURVE_METRICS,
  formatCurveValue,
  HOUR_MS,
  parseWindowDays,
  ptDayKey,
  ptDayLabel,
  ptHourLabel,
  resolveOpsSection,
  type CurveMetric,
  type CurvesData,
  type SummaryData,
} from "./ops/opsModel";
import { OpsOverviewPage } from "./ops/OpsOverviewPage";
import { OpsQualityPage } from "./ops/OpsQualityPage";
import { OpsSchemaPage } from "./ops/OpsSchemaPage";
import { OpsShell } from "./ops/OpsShell";
import { OpsTokensPage } from "./ops/OpsTokensPage";

export type Data = CurvesData;

const dashboard = makeFunctionReference<"query", { curves: boolean; refreshHour: number }, CurvesData>("ops:dashboard");
const summaryDashboard = makeFunctionReference<"query", { days: number }, SummaryData>("ops:dashboard");
const ingestSummaryQuery = makeFunctionReference<"query", Record<string, never>, IngestSummary | null>("ingestQueue:summary");

export function periods(data: Data) {
  return computePeriods(data);
}

type Series = ReturnType<typeof periods>["hours"];
function Curve({ rows, metric, unit, color }: { rows: Series; metric: CurveMetric; unit: string; color: string }) {
  const values = rows.map(r => r.point?.[metric]);
  const max = Math.max(0, ...values.map(v => v ?? 0));
  if (values.every(v => v == null)) return <span className="meta">No readings</span>;
  const points = values.map((v, i) =>
    v == null
      ? null
      : {
          x: 5 + (240 * i) / (values.length - 1),
          y: 43 - (36 * v) / (max || 1),
          text: rows[i]!.label + " · " + formatCurveValue(v, unit),
        },
  );
  return (
    <div className="ops-curve">
      <svg viewBox="0 0 250 48" role="img" aria-label={points.map(p => p?.text).filter(Boolean).join(", ")}>
        <path d="M5 43H245" stroke="var(--border)" />
        <path
          d={points.map((p, i) => (p ? (points[i - 1] ? "L" : "M") + p.x + "," + p.y : "")).join("")}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {points.map(
          (p, i) =>
            p && (
              <circle key={i} cx={p.x} cy={p.y} r={i === points.length - 1 ? 3.6 : 2.3} fill={color}>
                <title>{p.text}</title>
              </circle>
            ),
        )}
      </svg>
      <span className="meta">
        Peak
        <br />
        {formatCurveValue(max, unit)}
      </span>
    </div>
  );
}

/** Legacy compact view retained for direct unit tests and standalone rendering. */
export function OpsView({ data }: { data: Data }) {
  const { hours, days, now, start } = periods(data);
  const latest = data.latestJobAt ? Date.parse(data.latestJobAt) : null;
  const stale = latest !== null && now - latest > HOUR_MS / 2;
  const cap = data.budget.modalDailyUsd,
    spend = days.at(-1)?.point?.estUsd;
  const current = hours.at(-1)?.point;
  const checks = new Map(data.check.map(v => [v.key, v]));
  return (
    <div className="ops">
      <div className="heading">
        <div>
          <h1>Operations</h1>Modal jobs and ingestion efficiency
        </div>
        <div className="meta">
          <div style={{ color: stale ? "var(--amber)" : undefined }}>
            {latest === null
              ? "Latest job time unavailable"
              : "Data as of " +
                ptHourLabel(latest) +
                (ptDayKey(latest) === ptDayKey(now) ? "" : " · " + ptDayLabel(latest))}
            {stale && " · Stale"}
          </div>
          Queried {ptDayLabel(now)} · {ptHourLabel(now)}
        </div>
      </div>
      <div className="ops-top">
        <div className="panel pad">
          <b>Today’s Modal spend</b>
          <div className="ops-num">
            {formatCurveValue(spend, "$")} <span className="meta">estimated of {formatCurveValue(cap, "$")} daily cap</span>
          </div>
          {spend != null && (
            <div style={{ height: 6, background: "var(--rail)", borderRadius: 4 }}>
              <div
                style={{
                  height: 6,
                  width: Math.min(100, (100 * spend) / cap) + "%",
                  background: spend > cap ? "var(--amber)" : "var(--accent)",
                  borderRadius: 4,
                }}
              />
            </div>
          )}
          <div className="meta" style={{ marginTop: 8 }}>
            Completed jobs started since midnight PT. Modal bills daily.
          </div>
        </div>
        <div className="panel pad">
          <b>Open feedback · {data.feedback.open}</b>
          {!data.feedback.open && <p className="meta">No open items.</p>}
          {data.feedback.items.map(item => (
            <div key={item.id}>
              <span className="meta">
                {item.area} · {item.severity}{" "}
              </span>
              {item.title}
            </div>
          ))}
          {data.feedback.open > data.feedback.items.length && (
            <div className="meta">Showing the most recently updated items.</div>
          )}
        </div>
      </div>
      <div className="panel">
        <div className="ops-grid ops-head">
          <b>Metric</b>
          <div>
            Current hour
            <div className="meta">{ptHourLabel(start)} · partial</div>
          </div>
          <div>Median, active hours in prior 24</div>
          <div>
            Last 24 hours
            <div className="meta">
              {ptHourLabel(start - 23 * HOUR_MS)} – {ptHourLabel(start)}
            </div>
          </div>
          <div>
            Last 14 days
            <div className="meta">
              {days[0]!.label} – {days.at(-1)!.label}
            </div>
          </div>
        </div>
        {CURVE_METRICS.map(([key, label, unit]) => {
          const check = checks.get(key);
          const median = check && check.samples >= 4 ? check.median24 : null;
          return (
            <div key={key} className="ops-grid">
              <b>{label}</b>
              <div>
                <span className="ops-small meta">{ptHourLabel(start)} · partial</span>
                <b>{formatCurveValue(current?.[key], unit)}</b>
                {check && (
                  <div className="meta" style={{ color: check.status === "regressed" ? "var(--amber)" : undefined }}>
                    {check.status}
                  </div>
                )}
              </div>
              <div>
                <span className="ops-small meta">Median, active hours in prior 24</span>
                {formatCurveValue(median, unit)}
                {check && (
                  <div className="meta">
                    {check.samples} active {check.samples === 1 ? "hour" : "hours"}
                  </div>
                )}
              </div>
              <div className="ops-plot">
                <span className="ops-small meta">Last 24 hours · PT</span>
                <Curve rows={hours.slice(1)} metric={key} unit={unit} color="var(--accent)" />
              </div>
              <div className="ops-plot">
                <span className="ops-small meta">
                  {days[0]!.label} – {days.at(-1)!.label}
                </span>
                <Curve rows={days} metric={key} unit={unit} color="var(--blue)" />
              </div>
            </div>
          );
        })}
      </div>
      <p className="meta">
        Each chart starts at zero and uses its own peak. Gaps indicate missing readings. Medians require four active
        hours. A dollar total is flagged only when both the total and its rate exceed their medians by more than 25%.
        Tokens include cache reads for runs with verification records. Sources are runner traces and the ingestion ledger.
      </p>
    </div>
  );
}

export default function Ops({
  id = "",
  params,
  overview,
}: {
  id?: string;
  params?: URLSearchParams;
  overview?: OverviewData;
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

  const needsIngestSummary = section === "overview" || section === "quality" || section === "coverage";
  const ingestSummary = useQuery(ingestSummaryQuery, needsIngestSummary ? {} : "skip");

  const regressedCount = curves?.check.filter(c => c.status === "regressed").length;
  const openFeedback = summary?.feedback.open ?? curves?.feedback.open;

  return (
    <OpsShell section={section} curves={curves} openFeedback={openFeedback} regressedCount={regressedCount}>
      {section === "overview" && (
        <OpsOverviewPage curves={curves} summary={summary} ingestSummary={ingestSummary} overview={overview} />
      )}
      {section === "compute" && <OpsComputePage curves={curves} summary={summary} days={days} />}
      {section === "tokens" && <OpsTokensPage curves={curves} summary={summary} days={days} />}
      {section === "feedback" && <OpsFeedbackPage summary={summary} params={params} />}
      {section === "ingest" && <Ingest params={params} embedded />}
      {section === "schema" && <OpsSchemaPage overview={overview} />}
      {section === "quality" && (
        <OpsQualityPage curves={curves} summary={summary} ingestSummary={ingestSummary} overview={overview} />
      )}
      {section === "coverage" && <OpsCoveragePage ingestSummary={ingestSummary} overview={overview} />}
    </OpsShell>
  );
}
