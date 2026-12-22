import { OpsConvexPanel } from "./OpsConvexPanel";
import { whenPt, type ConvexSpend } from "./opsModel";
import { ArrowRight, ArrowUpRight } from "lucide-react";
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
  HOUR_MS,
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
  convex,
}: {
  convex?: ConvexSpend;
  curves?: CurvesData;
  summary?: SummaryData;
  ingestSummary?: IngestSummary | null;
  overview?: OverviewData;
}) {
  if (!curves && !summary && !overview) return <Skeleton />;

  const periods = curves ? computePeriods(curves) : null;
  const todaySpend = periods?.days.at(-1)?.point?.estUsd;
  const cap = curves?.budget.modalDailyUsd ?? summary?.budget.modalDailyUsd ?? 10;
  const now = curves ? Date.parse(curves.generatedAt) : Date.now();
  const latestJobMs = curves?.latestJobAt ? Date.parse(curves.latestJobAt) : null;
  const stale = latestJobMs !== null && now - latestJobMs > HOUR_MS / 2;

  const h = summary ? modalHeadline(summary) : null;
  const tok = summary ? tokenTotals(summary) : null;
  const corpus = corpusIntegritySummary(overview);
  const regressed = curves?.check.filter(c => c.status === "regressed") ?? [];
  const labelForMetric = new Map<string, string>(CURVE_METRICS.map(([k, label]) => [k, label]));
  const unitForMetric = new Map<string, string>(CURVE_METRICS.map(([k, , unit]) => [k, unit]));
  const currentHour = periods?.hours.at(-1)?.point;

  const openFeedbackItems = summary
    ? sortFeedback(summary.feedback.items).filter(i => i.status === "open" || i.status === "in_progress")
    : [];
  const openCount = summary?.feedback.open ?? curves?.feedback.open ?? 0;

  // Build an opinionated attention queue: only surface items that actually need action.
  const attention: { id: string; text: string; detail: string; href: string; cta: string }[] = [];
  if (todaySpend != null && todaySpend > cap) {
    attention.push({
      id: "over-cap",
      text: `Today's Modal spend (${usd(todaySpend)}) exceeded the ${usd(cap, 0)} daily cap.`,
      detail: `${pct(todaySpend / cap, 0)} of daily budget`,
      href: opsSectionPath("compute"),
      cta: "Inspect Compute",
    });
  }
  if (convex?.overPace) {
    attention.push({
      id: "convex-pace",
      text: `Convex is on course for ${usd(convex.projectedUsd ?? 0, 0)} on demand this billing period against a ${usd(convex.limitUsd, 0)} limit (estimate).`,
      detail: `${usd(convex.usedUsd ?? 0)} so far`,
      href: opsSectionPath("compute"),
      cta: "Inspect Convex",
    });
  }
  if (convex?.stale) {
    attention.push({
      id: "convex-stale",
      text: "Convex spend figures are stale.",
      detail: convex.collectedAt ? `Last collected ${whenPt(convex.collectedAt)}` : "Never collected",
      href: opsSectionPath("compute"),
      cta: "Inspect Convex",
    });
  }
  for (const c of regressed) {
    const label = labelForMetric.get(c.key) ?? c.key;
    const unit = unitForMetric.get(c.key) ?? "";
    const cur = formatCurveValue(currentHour?.[c.key], unit);
    const med = c.samples >= 4 ? formatCurveValue(c.median24, unit) : "—";
    attention.push({
      id: `reg-${c.key}`,
      text: `${label} regressed this hour (${cur} vs ${med} 24h median).`,
      detail: `${c.samples} active hours sampled`,
      href: opsSectionPath(c.key === "tokensPerVerified" ? "tokens" : "compute"),
      cta: c.key === "tokensPerVerified" ? "Tokens" : "Compute",
    });
  }
  if (corpus && !corpus.editionMatchesPublished) {
    attention.push({
      id: "edition-drift",
      text: `Catalogue edition (#${corpus.stats.editionSeq ?? "?"}) trails published edition #${corpus.tip.published ?? "?"}.`,
      detail: "Explorer sync needed",
      href: opsSectionPath("quality"),
      cta: "Data Quality",
    });
  }
  if (stale) {
    attention.push({
      id: "stale-jobs",
      text: "Modal runner telemetry is older than 30 minutes.",
      detail: "Idle runner or delayed sync",
      href: opsSectionPath("quality"),
      cta: "Sync health",
    });
  }
  for (const item of openFeedbackItems.slice(0, 3)) {
    attention.push({
      id: item.id,
      text: item.title,
      detail: `${FEEDBACK_STATUS_LABEL[item.status]} · ${item.area} · ${item.severity}`,
      href: opsSectionPath("feedback", { status: item.status }),
      cta: "Feedback",
    });
  }

  return (
    <>
      <div className="ops-strip">
        <div className="ops-metric">
          <div className="ops-metric-label">Today&apos;s Modal spend</div>
          <div className={`ops-metric-value${todaySpend != null && todaySpend > cap ? " is-rust" : ""}`}>
            {formatCurveValue(todaySpend, "$")}
          </div>
          <div className="ops-metric-note">of {usd(cap, 0)} daily cap (PT)</div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">Tokens / verified</div>
          <div className="ops-metric-value is-blue">
            {summary ? formatTokens(summary.yield.tokensPerVerifiedResult) : "—"}
          </div>
          <div className="ops-metric-note">
            {summary ? `${usdSmall(summary.yield.costPerVerifiedResultUsd)} Modal / result` : "Loading…"}
          </div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">Open feedback</div>
          <div className={`ops-metric-value${openCount > 0 ? " is-rust" : ""}`}>{count(openCount)}</div>
          <div className="ops-metric-note">
            {summary ? `${count(summary.feedback.byStatus.in_progress ?? 0)} in progress · ${count(summary.feedback.byStatus.done ?? 0)} done` : "Loading…"}
          </div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">Published edition</div>
          <div className="ops-metric-value">{corpus?.tip.published != null ? `#${corpus.tip.published}` : "—"}</div>
          <div className="ops-metric-note">
            {corpus ? `${count(corpus.stats.totalConflicts)} conflicts · ${count(corpus.stats.totalOpenDefeaters ?? 0)} open doubts` : "Loading…"}
          </div>
        </div>
      </div>

      <section className={`ops-callout${attention.length === 0 ? " is-calm" : ""}`} aria-label="Attention queue">
        <div className="ops-callout-head">
          <span>
            {attention.length > 0
              ? `Needs attention now · ${attention.length} ${attention.length === 1 ? "item" : "items"}`
              : "All clear"}
          </span>
          {openFeedbackItems.length > 3 && (
            <a href={opsSectionPath("feedback")}>See all {count(openFeedbackItems.length)} active feedback →</a>
          )}
        </div>
        {attention.length === 0 ? (
          <p style={{ fontSize: 14, color: "var(--dim)" }}>
            Spend is under cap, no hourly metrics are regressed, editions are in sync, and no feedback is waiting.
          </p>
        ) : (
          <ul className="ops-attention-list">
            {attention.map(item => (
              <li key={item.id}>
                <div>
                  <strong>{item.text}</strong> <span className="ops-meta">· {item.detail}</span>
                </div>
                <a href={item.href}>{item.cta} →</a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <OpsConvexPanel data={convex} compact />

      <section>
        <div className="ops-sec-head">
          <h2>Dedicated workspaces</h2>
          <span className="ops-meta">Open any area for charts, breakdowns, and filters</span>
        </div>
        <div className="ops-directory">
          <a className="ops-dir-row" href={opsSectionPath("compute")}>
            <div className="ops-dir-head">
              <span className="ops-dir-title">Modal &amp; Compute</span>
              <ArrowRight size={15} aria-hidden="true" />
            </div>
            <div className="ops-dir-stat">
              {h ? `${usd(h.estTotal)} estimated (14d) · ${pct(h.failedShare, 1)} on failed jobs` : "Loading…"}
            </div>
            <div className="ops-dir-sub">
              Daily spend vs cap, hourly regression curves, job-kind and branch-class costs.
            </div>
          </a>

          <a className="ops-dir-row" href={opsSectionPath("tokens")}>
            <div className="ops-dir-head">
              <span className="ops-dir-title">Token Usage</span>
              <ArrowRight size={15} aria-hidden="true" />
            </div>
            <div className="ops-dir-stat">
              {tok ? `${formatTokens(tok.total)} tokens · ${pct(tok.cacheHitShare, 1)} cache read share` : "Loading…"}
            </div>
            <div className="ops-dir-sub">
              Provider and model totals, daily stacked volume, and verified-result yield.
            </div>
          </a>

          <a className="ops-dir-row" href={opsSectionPath("feedback")}>
            <div className="ops-dir-head">
              <span className="ops-dir-title">Feedback</span>
              <ArrowRight size={15} aria-hidden="true" />
            </div>
            <div className="ops-dir-stat">
              {summary
                ? `${count(openCount)} open · ${count(summary.feedback.byStatus.in_progress ?? 0)} in progress · ${count(summary.feedback.byStatus.done ?? 0)} done`
                : `${count(openCount)} open`}
            </div>
            <div className="ops-dir-sub">
              Active friction queue first, with status, area, severity filters and measured effects.
            </div>
          </a>

          <a className="ops-dir-row" href={opsSectionPath("ingest")}>
            <div className="ops-dir-head">
              <span className="ops-dir-title">Ingest Pipeline</span>
              <ArrowRight size={15} aria-hidden="true" />
            </div>
            <div className="ops-dir-stat">
              {ingestSummary
                ? `${count(ingestSummary.queue.total)} papers · ${count(ingestSummary.queue.byStatus.verified ?? 0)} verified${
                    ingestSummary.ledger.waves[0] ? ` · ${ingestSummary.ledger.waves[0].wave}` : ""
                  }`
                : "Loading…"}
            </div>
            <div className="ops-dir-sub">
              Paper queue funnel, full-text readiness, recent waves, and searchable extraction log.
            </div>
          </a>

          <a className="ops-dir-row" href={opsSectionPath("schema")}>
            <div className="ops-dir-head">
              <span className="ops-dir-title">Schema</span>
              <ArrowRight size={15} aria-hidden="true" />
            </div>
            <div className="ops-dir-stat">
              {corpus
                ? `${corpus.stats.entityCounts.length} entity kinds · ${corpus.stats.evidenceCounts.length} evidence kinds · ${count(corpus.stats.totalEdges)} edges`
                : "Loading…"}
            </div>
            <div className="ops-dir-sub">
              Catalogue and argument-graph record counts, edition SHA-256 digests, and Zod links.
            </div>
          </a>

          <a className="ops-dir-row" href={opsSectionPath("quality")}>
            <div className="ops-dir-head">
              <span className="ops-dir-title">Data Quality</span>
              <ArrowRight size={15} aria-hidden="true" />
            </div>
            <div className="ops-dir-stat">
              {corpus
                ? `${count(corpus.stats.totalConflicts)} source conflicts · ${count(corpus.stats.totalOpenDefeaters ?? 0)} open defeaters`
                : "Loading…"}
            </div>
            <div className="ops-dir-sub">
              Highest-friction clinical slices, sync health, and links to audit and freshness gates.
            </div>
          </a>

          <a className="ops-dir-row" href={opsSectionPath("coverage")}>
            <div className="ops-dir-head">
              <span className="ops-dir-title">Coverage</span>
              <ArrowRight size={15} aria-hidden="true" />
            </div>
            <div className="ops-dir-stat">
              {corpus
                ? `${pct(corpus.fullTextPct, 1)} full-text papers · ${count(corpus.slicesWithDecisions)} of ${count(corpus.stats.totalSlices)} slices with decisions`
                : "Loading…"}
            </div>
            <div className="ops-dir-sub">
              Claim facet coverage, clinical slice decision matrix, and world-denominator reports.
            </div>
          </a>

          <a className="ops-dir-row" href="/evals">
            <div className="ops-dir-head">
              <span className="ops-dir-title">Evaluations</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </div>
            <div className="ops-dir-stat">Suites, ablation runs &amp; case traces</div>
            <div className="ops-dir-sub">
              Inspect clinical judgment, graph skill impact, and ratcheted test floors.
            </div>
          </a>
        </div>
      </section>

      {curves && (
        <details className="ops-disclosure">
          <summary>
            <span>All 9 live hourly checks</span>
            <span className="ops-disclosure-hint">
              {regressed.length > 0 ? `${regressed.length} regressed` : "All ok"} · expand table
            </span>
          </summary>
          <div className="ops-disclosure-body flush ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  <th className="num">Current hour</th>
                  <th className="num">24h median</th>
                  <th className="num">Samples</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {CURVE_METRICS.map(([key, label, unit]) => {
                  const check = curves.check.find(c => c.key === key);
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
                        {check ? <span className={`ops-pill is-${check.status}`}>{check.status}</span> : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </details>
      )}

      <details className="ops-disclosure">
        <summary>
          <span>Build-time reference reports on onco.cc</span>
          <span className="ops-disclosure-hint">Schema, audit, freshness, completeness, gaps &amp; status</span>
        </summary>
        <div className="ops-disclosure-body">
          <div className="ops-ref-grid">
            {[
              STATIC_SCHEMA_LINKS[0]!,
              STATIC_QUALITY_LINKS[0]!,
              STATIC_QUALITY_LINKS[1]!,
              STATIC_QUALITY_LINKS[2]!,
              STATIC_COVERAGE_LINKS[0]!,
              STATIC_COVERAGE_LINKS[1]!,
            ].map(link => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="ops-ref-card"
              >
                <div className="ops-ref-head">
                  <span>{link.title}</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </div>
                <p>{link.description}</p>
              </a>
            ))}
          </div>
        </div>
      </details>
    </>
  );
}
