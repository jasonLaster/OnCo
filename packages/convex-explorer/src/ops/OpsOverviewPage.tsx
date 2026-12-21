import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Coins,
  Cpu,
  Database,
  MessageSquareWarning,
  PieChart,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import type { OverviewData } from "../api";
import { count } from "../format";
import type { IngestSummary } from "../Ingest";
import { Skeleton } from "../ui";
import {
  computePeriods,
  corpusIntegritySummary,
  CURVE_METRICS,
  FEEDBACK_STATUS_LABEL,
  formatCurveValue,
  formatTokens,
  modalHeadline,
  opsSectionPath,
  pct,
  sortFeedback,
  STATIC_COVERAGE_LINKS,
  STATIC_QUALITY_LINKS,
  STATIC_SCHEMA_LINKS,
  tokenTotals,
  usd,
  usdSmall,
  type CurvesData,
  type SummaryData,
} from "./opsModel";

export function OpsOverviewPage({
  curves,
  summary,
  ingestSummary,
  overview,
}: {
  curves?: CurvesData;
  summary?: SummaryData;
  ingestSummary?: IngestSummary | null;
  overview?: OverviewData;
}) {
  if (!curves && !summary && !overview) return <Skeleton />;

  const regressed = curves?.check.filter(c => c.status === "regressed") ?? [];
  const periods = curves ? computePeriods(curves) : null;
  const todaySpend = periods?.days.at(-1)?.point?.estUsd;
  const cap = curves?.budget.modalDailyUsd ?? summary?.budget.modalDailyUsd ?? 10;
  const h = summary ? modalHeadline(summary) : null;
  const tok = summary ? tokenTotals(summary) : null;
  const corpus = corpusIntegritySummary(overview);
  const topFeedback = summary
    ? sortFeedback(summary.feedback.items).filter(i => i.status === "open" || i.status === "in_progress").slice(0, 3)
    : [];
  const labelForMetric = new Map<string, string>(CURVE_METRICS.map(([k, label]) => [k, label]));
  const currentHour = periods?.hours.at(-1)?.point;

  return (
    <>
      {regressed.length > 0 && (
        <div className="ops-alert" role="status">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>
              {regressed.length} hourly {regressed.length === 1 ? "metric" : "metrics"} regressed
            </strong>{" "}
            against the prior 24 active-hour median:{" "}
            {regressed.map(c => labelForMetric.get(c.key) ?? c.key).join(", ")}.
          </div>
          <a href={opsSectionPath("compute")}>Inspect Modal &amp; Compute →</a>
        </div>
      )}

      <div className="ops-cards">
        {/* Modal & Compute */}
        <section className="ops-card">
          <div className="ops-card-head">
            <span className="ops-card-title">
              <Cpu size={17} aria-hidden="true" />
              Modal &amp; Compute
            </span>
            <a className="ops-card-link" href={opsSectionPath("compute")}>
              Open <ArrowRight size={14} aria-hidden="true" />
            </a>
          </div>
          <div>
            <div className="ops-stat-row">
              <div>
                <strong>{formatCurveValue(todaySpend, "$")}</strong>
                <span>today (PT) of {usd(cap, 0)} cap</span>
              </div>
              <div>
                <strong>{h ? usd(h.estTotal) : "—"}</strong>
                <span>14d estimated</span>
              </div>
              <div>
                <strong>{h ? pct(h.failedShare, 1) : "—"}</strong>
                <span>failed share</span>
              </div>
            </div>
            {todaySpend != null && (
              <div className="ops-progress" style={{ marginTop: 10 }}>
                <i
                  className={todaySpend > cap ? "is-amber" : undefined}
                  style={{ width: `${Math.min(100, (100 * todaySpend) / cap)}%` }}
                />
              </div>
            )}
          </div>
          <p className="meta" style={{ margin: 0 }}>
            {h
              ? `${count(h.jobs)} traced jobs · ${h.billedTotal !== null ? `${usd(h.billedTotal)} billed` : "no bill in window"} · ${count(h.interrupted)} interrupted`
              : "Loading 14-day compute totals…"}
          </p>
        </section>

        {/* Token Usage */}
        <section className="ops-card">
          <div className="ops-card-head">
            <span className="ops-card-title">
              <Coins size={17} aria-hidden="true" />
              Token Usage
            </span>
            <a className="ops-card-link" href={opsSectionPath("tokens")}>
              Open <ArrowRight size={14} aria-hidden="true" />
            </a>
          </div>
          <div className="ops-stat-row">
            <div>
              <strong>{summary ? formatTokens(summary.yield.tokensPerVerifiedResult) : "—"}</strong>
              <span>tokens / verified</span>
            </div>
            <div>
              <strong>{summary ? usdSmall(summary.yield.costPerVerifiedResultUsd) : "—"}</strong>
              <span>Modal $ / verified</span>
            </div>
            <div>
              <strong>{tok ? pct(tok.cacheHitShare, 1) : "—"}</strong>
              <span>cache read share</span>
            </div>
          </div>
          <p className="meta" style={{ margin: 0 }}>
            {tok
              ? `${formatTokens(tok.total)} total tokens · ${count(tok.verifiedResults)} verified results across ${count(tok.tasks)} tasks`
              : "Loading 14-day token breakdown…"}
          </p>
        </section>

        {/* Feedback */}
        <section className="ops-card">
          <div className="ops-card-head">
            <span className="ops-card-title">
              <MessageSquareWarning size={17} aria-hidden="true" />
              Feedback
            </span>
            <a className="ops-card-link" href={opsSectionPath("feedback")}>
              Open <ArrowRight size={14} aria-hidden="true" />
            </a>
          </div>
          <div className="ops-stat-row">
            <div>
              <strong style={{ color: (summary?.feedback.open ?? curves?.feedback.open ?? 0) > 0 ? "var(--amber)" : undefined }}>
                {count(summary?.feedback.open ?? curves?.feedback.open ?? 0)}
              </strong>
              <span>open</span>
            </div>
            <div>
              <strong>{summary ? count(summary.feedback.byStatus.in_progress ?? 0) : "—"}</strong>
              <span>in progress</span>
            </div>
            <div>
              <strong>{summary ? count(summary.feedback.byStatus.done ?? 0) : "—"}</strong>
              <span>done</span>
            </div>
          </div>
          {topFeedback.length > 0 ? (
            <ul className="ops-mini-list">
              {topFeedback.map(item => (
                <li key={item.id}>
                  <span className={`ops-status is-${item.status}`}>{FEEDBACK_STATUS_LABEL[item.status]}</span>
                  <span>{item.title}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="meta" style={{ margin: 0 }}>
              {summary ? "No open or in-progress feedback items." : "Loading feedback queue…"}
            </p>
          )}
        </section>

        {/* Ingest Pipeline */}
        <section className="ops-card">
          <div className="ops-card-head">
            <span className="ops-card-title">
              <Workflow size={17} aria-hidden="true" />
              Ingest Pipeline
            </span>
            <a className="ops-card-link" href={opsSectionPath("ingest")}>
              Open <ArrowRight size={14} aria-hidden="true" />
            </a>
          </div>
          <div className="ops-stat-row">
            <div>
              <strong>{ingestSummary ? count(ingestSummary.queue.total) : "—"}</strong>
              <span>queued papers</span>
            </div>
            <div>
              <strong>{ingestSummary ? count(ingestSummary.queue.byStatus.extracted ?? 0) : "—"}</strong>
              <span>extracted</span>
            </div>
            <div>
              <strong>{ingestSummary ? count(ingestSummary.queue.byStatus.verified ?? 0) : "—"}</strong>
              <span>verified</span>
            </div>
          </div>
          <p className="meta" style={{ margin: 0 }}>
            {ingestSummary
              ? `${count(ingestSummary.queue.fullTextReady)} full-text cached · ${count(ingestSummary.queue.pdfStored)} PDFs${
                  ingestSummary.ledger.waves[0] ? ` · latest wave ${ingestSummary.ledger.waves[0].wave}` : ""
                }`
              : ingestSummary === null
                ? "Ingest queue has not been synced yet."
                : "Loading ingest queue…"}
          </p>
        </section>

        {/* Schema & Data Quality */}
        <section className="ops-card">
          <div className="ops-card-head">
            <span className="ops-card-title">
              <ShieldCheck size={17} aria-hidden="true" />
              Schema &amp; Data Quality
            </span>
            <span style={{ display: "inline-flex", gap: 10 }}>
              <a className="ops-card-link" href={opsSectionPath("schema")}>
                Schema
              </a>
              <a className="ops-card-link" href={opsSectionPath("quality")}>
                Quality <ArrowRight size={14} aria-hidden="true" />
              </a>
            </span>
          </div>
          <div className="ops-stat-row">
            <div>
              <strong>{corpus ? count(corpus.stats.totalConflicts) : "—"}</strong>
              <span>source conflicts</span>
            </div>
            <div>
              <strong>
                {corpus?.stats.totalOpenDefeaters != null ? count(corpus.stats.totalOpenDefeaters) : "—"}
              </strong>
              <span>open defeaters</span>
            </div>
            <div>
              <strong>{corpus?.tip.published != null ? `#${corpus.tip.published}` : "—"}</strong>
              <span>published edition</span>
            </div>
          </div>
          <p className="meta" style={{ margin: 0 }}>
            {corpus
              ? `${corpus.stats.entityCounts.length} entity kinds · ${corpus.stats.evidenceCounts.length} evidence kinds · ${count(corpus.stats.conflictPapers)} papers with conflicts`
              : "Loading corpus integrity…"}
          </p>
        </section>

        {/* Coverage */}
        <section className="ops-card">
          <div className="ops-card-head">
            <span className="ops-card-title">
              <PieChart size={17} aria-hidden="true" />
              Coverage
            </span>
            <a className="ops-card-link" href={opsSectionPath("coverage")}>
              Open <ArrowRight size={14} aria-hidden="true" />
            </a>
          </div>
          <div className="ops-stat-row">
            <div>
              <strong>{corpus ? pct(corpus.fullTextPct, 1) : "—"}</strong>
              <span>full-text papers</span>
            </div>
            <div>
              <strong>{corpus ? count(corpus.stats.totalSlices) : "—"}</strong>
              <span>clinical slices</span>
            </div>
            <div>
              <strong>{corpus ? count(corpus.stats.totalDecisionModels) : "—"}</strong>
              <span>decision models</span>
            </div>
          </div>
          <p className="meta" style={{ margin: 0 }}>
            {corpus
              ? `${count(corpus.stats.fullTextPapers)} of ${count(corpus.paperCount)} papers · ${count(corpus.stats.totalPaperResults)} results · ${count(corpus.stats.totalClaims)} claims`
              : "Loading corpus coverage…"}
          </p>
        </section>
      </div>

      {curves && (
        <section>
          <div className="ops-section-head">
            <h2>Live hourly checks</h2>
            <a href={opsSectionPath("compute")}>Full 24h &amp; 14d curves →</a>
          </div>
          <div className="panel ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  <th className="num">Current hour (partial)</th>
                  <th className="num">24h active median</th>
                  <th className="num">Samples</th>
                  <th>Status</th>
                  <th>Drill down</th>
                </tr>
              </thead>
              <tbody>
                {CURVE_METRICS.map(([key, label, unit]) => {
                  const check = curves.check.find(c => c.key === key);
                  const dest = key === "tokensPerVerified" ? "tokens" : "compute";
                  return (
                    <tr key={key}>
                      <td>
                        <strong>{label}</strong>
                      </td>
                      <td className="num">{formatCurveValue(currentHour?.[key], unit)}</td>
                      <td className="num">
                        {check && check.samples >= 4 ? formatCurveValue(check.median24, unit) : "—"}
                      </td>
                      <td className="num">{check ? count(check.samples) : "—"}</td>
                      <td>
                        {check ? <span className={`ops-status is-${check.status}`}>{check.status}</span> : "—"}
                      </td>
                      <td>
                        <a href={opsSectionPath(dest)}>{dest === "tokens" ? "Token Usage" : "Modal & Compute"}</a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section>
        <div className="ops-section-head">
          <h2>Build-time reference reports on onco.cc</h2>
          <span className="meta">
            <Database size={13} aria-hidden="true" style={{ verticalAlign: "-2px", marginRight: 5 }} />
            Static build audits, Zod data dictionary, and world denominators
          </span>
        </div>
        <div className="ops-ref-grid">
          {[STATIC_SCHEMA_LINKS[0]!, STATIC_QUALITY_LINKS[0]!, STATIC_QUALITY_LINKS[1]!, STATIC_QUALITY_LINKS[2]!, STATIC_COVERAGE_LINKS[0]!, STATIC_COVERAGE_LINKS[1]!].map(
            link => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="ops-ref-card"
              >
                <div className="ops-ref-card-head">
                  <span>{link.title}</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </div>
                <p>{link.description}</p>
              </a>
            ),
          )}
        </div>
      </section>
    </>
  );
}
