import { OpsConvexPanel } from "./OpsConvexPanel";
import type { ConvexSpend } from "./opsModel";
import { count } from "../format";
import { setParams } from "../router";
import { Empty, Skeleton } from "../ui";
import { OpsCurvesTable } from "./OpsCurvesTable";
import {
  computePeriods,
  dayCost,
  formatCurveValue,
  modalHeadline,
  pct,
  shortDay,
  usd,
  WINDOW_OPTIONS,
  type CurveMetric,
  type CurvesData,
  type ModalDay,
  type SummaryData,
  type WindowDays,
} from "./opsModel";

const ALL_COMPUTE_METRICS: readonly CurveMetric[] = [
  "estUsd",
  "usdPerJob",
  "failedUsd",
  "failedUsdPct",
  "cpuUtilPct",
  "memOverPct",
  "meanWallS",
  "fullSuiteRuns",
];

const CORE_COMPUTE_METRICS: readonly CurveMetric[] = ["estUsd", "failedUsdPct", "cpuUtilPct", "memOverPct"];

function niceMax(v: number): number {
  const p = 10 ** Math.floor(Math.log10(Math.max(v, 1)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function barPath(x: number, y: number, w: number, h: number): string {
  const r = Math.min(3, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

function DailySpendChart({ days, budget }: { days: ModalDay[]; budget: number }) {
  if (!days.length) return null;
  const W = 640, H = 205, L = 48, R = 12, T = 14, B = 28;
  const top = niceMax(Math.max(budget, ...days.map(d => Math.max(d.estUsd, d.billedUsd ?? 0))) * 1.08);
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  const slot = (W - L - R) / days.length;
  const bw = Math.max(4, Math.min(18, (slot - 8) / 2));
  const every = days.length > 16 ? 4 : days.length > 9 ? 2 : 1;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => top * f);
  const summary = days
    .map(d => `${shortDay(d.day)}: estimated ${usd(d.estUsd)}, billed ${d.billedUsd === null ? "not yet" : usd(d.billedUsd)}`)
    .join("; ");

  return (
    <div className="ops-box pad">
      <div className="ops-chart-legend">
        <strong style={{ color: "var(--ink)" }}>Daily Modal spend ({days.length} UTC days)</strong>
        <span>
          <i className="ops-swatch" style={{ background: "var(--blue)" }} />
          Estimated from traces
        </span>
        <span>
          <i className="ops-swatch" style={{ background: "var(--rust)" }} />
          Billed by Modal
        </span>
        <span>
          <span
            aria-hidden="true"
            style={{
              display: "inline-block",
              width: 14,
              borderTop: "2px dashed var(--dim)",
              marginRight: 5,
              verticalAlign: "middle",
            }}
          />
          {usd(budget, 0)} daily budget
        </span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="ops-svg-chart"
        role="img"
        aria-label={`Daily Modal spend against a ${usd(budget, 0)} budget. ${summary}.`}
      >
        {ticks.map(v => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--hair-soft)" strokeOpacity={v === 0 ? 1 : 0.8} />
            <text x={L - 7} y={y(v)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="var(--muted)">
              {usd(v, 0)}
            </text>
          </g>
        ))}
        {days.map((d, i) => {
          const cx = L + slot * i + slot / 2;
          const bars: [string, number | null, string][] = [
            ["var(--blue)", d.jobs === 0 && d.estUsd === 0 ? null : d.estUsd, "estimated"],
            ["var(--rust)", d.billedUsd, "billed"],
          ];
          return (
            <g key={d.day}>
              {bars.map(([fill, v, label], j) =>
                v === null || v <= 0 ? null : (
                  <path key={label} d={barPath(cx - bw - 1 + j * (bw + 2), y(v), bw, y(0) - y(v))} fill={fill}>
                    <title>{`${shortDay(d.day)}, ${label}: ${usd(v)}`}</title>
                  </path>
                ),
              )}
              {i % every === (days.length - 1) % every && (
                <text x={cx} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--muted)">
                  {shortDay(d.day)}
                </text>
              )}
            </g>
          );
        })}
        <line
          x1={L}
          x2={W - R}
          y1={y(budget)}
          y2={y(budget)}
          stroke="var(--ink)"
          strokeOpacity={0.7}
          strokeWidth={1.5}
          strokeDasharray="5 3"
        />
      </svg>
    </div>
  );
}

export function OpsComputePage({
  curves,
  summary,
  days,
  convex,
}: {
  curves?: CurvesData;
  summary?: SummaryData;
  days: WindowDays;
  convex?: ConvexSpend;
}) {
  if (!curves && !summary) return <Skeleton />;

  const todaySpend = curves ? computePeriods(curves).days.at(-1)?.point?.estUsd : undefined;
  const cap = curves?.budget.modalDailyUsd ?? summary?.budget.modalDailyUsd ?? 10;
  const h = summary ? modalHeadline(summary) : null;
  const kinds = summary ? [...summary.modal.byKind].sort((a, b) => b.estUsd - a.estUsd) : [];
  const branches = summary ? [...summary.modal.byBranchClass].sort((a, b) => b.estUsd - a.estUsd) : [];
  const maxKindUsd = Math.max(1e-9, ...kinds.map(k => k.estUsd));
  const maxBranchUsd = Math.max(1e-9, ...branches.map(b => b.estUsd));

  // Opinionated: promote any regressed metric into the primary curve list, hide remaining ok metrics in a disclosure.
  const regressedKeys = new Set(curves?.check.filter(c => c.status === "regressed").map(c => c.key) ?? []);
  const primaryMetrics = ALL_COMPUTE_METRICS.filter(m => CORE_COMPUTE_METRICS.includes(m) || regressedKeys.has(m));
  const secondaryMetrics = ALL_COMPUTE_METRICS.filter(m => !primaryMetrics.includes(m));
  const topKinds = kinds.slice(0, 5);

  return (
    <>
      <OpsConvexPanel data={convex} />

      <div className="ops-sec-head" style={{ marginBottom: 0 }}>
        <h2>Modal</h2>
      </div>
      <div className="ops-controls">
        <div className="ops-pills" role="group" aria-label="Time window">
          {WINDOW_OPTIONS.map(n => (
            <button
              key={n}
              type="button"
              aria-pressed={days === n}
              onClick={() => setParams({ days: n === 14 ? undefined : String(n) })}
            >
              Last {n} days
            </button>
          ))}
        </div>
        {h && (
          <span className="ops-meta">
            {h.daysOver > 0
              ? `${h.daysOver} of ${h.days.length} UTC days exceeded the ${usd(h.budget, 0)} cap`
              : `No UTC day exceeded the ${usd(h.budget, 0)} cap`}
          </span>
        )}
      </div>

      <div className="ops-strip">
        <div className="ops-metric">
          <div className="ops-metric-label">Today (PT) vs cap</div>
          <div className={`ops-metric-value${todaySpend != null && todaySpend > cap ? " is-rust" : ""}`}>
            {formatCurveValue(todaySpend, "$")}
          </div>
          {todaySpend != null && (
            <div className="ops-progress" style={{ marginTop: 4 }}>
              <i
                className={todaySpend > cap ? "is-rust" : undefined}
                style={{ width: `${Math.min(100, (100 * todaySpend) / cap)}%` }}
              />
            </div>
          )}
          <div className="ops-metric-note">of {usd(cap)} daily cap</div>
        </div>

        <div className="ops-metric">
          <div className="ops-metric-label">Estimated ({days}d)</div>
          <div className="ops-metric-value">{h ? usd(h.estTotal) : "—"}</div>
          <div className="ops-metric-note">
            {h ? `${count(h.jobs)} jobs${h.billedTotal !== null ? ` · ${usd(h.billedTotal)} billed` : ""}` : "Loading…"}
          </div>
        </div>

        <div className="ops-metric">
          <div className="ops-metric-label">Spent on failed jobs</div>
          <div className={`ops-metric-value${(h?.failedShare ?? 0) >= 0.2 ? " is-rust" : ""}`}>
            {h ? pct(h.failedShare, 1) : "—"}
          </div>
          <div className="ops-metric-note">
            {h ? `${usd(h.failedUsd)} across ${count(h.failedJobs)} failures` : "Loading…"}
          </div>
        </div>

        <div className="ops-metric">
          <div className="ops-metric-label">Interrupted runs</div>
          <div className="ops-metric-value">{h ? count(h.interrupted) : "—"}</div>
          <div className="ops-metric-note">runs without a written summary</div>
        </div>
      </div>

      {curves && (
        <div style={{ display: "grid", gap: 12 }}>
          <OpsCurvesTable
            data={curves}
            only={primaryMetrics}
            title="Key hourly & 14-day signals"
            note="Any regressed metric is promoted here automatically. Medians require at least four active hours."
          />
          {secondaryMetrics.length > 0 && (
            <details className="ops-disclosure">
              <summary>
                <span>Show remaining {secondaryMetrics.length} hourly compute metrics</span>
                <span className="ops-disclosure-hint">All currently within baseline</span>
              </summary>
              <div className="ops-disclosure-body flush">
                <OpsCurvesTable data={curves} only={secondaryMetrics} />
              </div>
            </details>
          )}
        </div>
      )}

      {h && h.days.length > 0 && (
        <section style={{ display: "grid", gap: 12 }}>
          <div className="ops-sec-head" style={{ marginBottom: 0 }}>
            <h2>Daily spend</h2>
            <span className="ops-meta">Estimated from traces vs Modal billing · last {days} days</span>
          </div>
          <DailySpendChart days={h.days} budget={h.budget} />
          {h.untracedBilledDays > 0 && (
            <p className="ops-meta">
              {h.untracedBilledDays === 1 ? "One day was" : `${h.untracedBilledDays} days were`} billed with no traced
              jobs.
            </p>
          )}
          <details className="ops-disclosure">
            <summary>
              <span>Daily UTC breakdown table</span>
              <span className="ops-disclosure-hint">{h.days.length} days · jobs, failures, CPU &amp; memory</span>
            </summary>
            <div className="ops-disclosure-body flush ops-table-wrap">
              <table className="ops-table">
                <thead>
                  <tr>
                    <th>Day (UTC)</th>
                    <th className="num">Estimated</th>
                    <th className="num">Billed</th>
                    <th className="num">Jobs</th>
                    <th className="num">Failed</th>
                    <th className="num">Failed $</th>
                    <th className="num">CPU</th>
                    <th className="num">Mem</th>
                    <th className="num">Interrupted</th>
                  </tr>
                </thead>
                <tbody>
                  {[...h.days].reverse().map(d => (
                    <tr key={d.day}>
                      <td>
                        <strong>{shortDay(d.day)}</strong>{" "}
                        {dayCost(d) > h.budget && <span className="ops-pill is-regressed">over cap</span>}
                      </td>
                      <td className="num">{d.jobs === 0 && d.estUsd === 0 ? "no traces" : usd(d.estUsd)}</td>
                      <td className="num">{d.billedUsd === null ? "not yet" : usd(d.billedUsd)}</td>
                      <td className="num">{count(d.jobs)}</td>
                      <td className="num">{count(d.failedJobs)}</td>
                      <td className="num">{usd(d.failedUsd)}</td>
                      <td className="num">{d.jobs ? `${d.cpuUtilPct}%` : "—"}</td>
                      <td className="num">{d.jobs ? `${d.memUtilPct}%` : "—"}</td>
                      <td className="num">{count(d.interruptedRuns)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>
      )}

      {summary && topKinds.length > 0 && (
        <section style={{ display: "grid", gap: 12 }}>
          <div className="ops-sec-head" style={{ marginBottom: 0 }}>
            <h2>Top cost drivers</h2>
            <span className="ops-meta">Top {topKinds.length} job kinds by estimated spend · last {days} days</span>
          </div>
          <div className="ops-box ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Job kind</th>
                  <th className="num">Jobs</th>
                  <th>Estimated</th>
                  <th className="num">Failed $</th>
                  <th className="num">CPU used</th>
                  <th className="num">Mem used</th>
                </tr>
              </thead>
              <tbody>
                {topKinds.map(k => (
                  <tr key={k.kind}>
                    <td>
                      <code>{k.kind}</code>
                    </td>
                    <td className="num">{count(k.jobs)}</td>
                    <td>
                      <span className="ops-meter">
                        <span>{usd(k.estUsd)}</span>
                        <span className="ops-meter-rail" aria-hidden="true">
                          <i style={{ width: `${Math.max(3, (100 * k.estUsd) / maxKindUsd)}%` }} />
                        </span>
                      </span>
                    </td>
                    <td className="num">
                      {usd(k.failedUsd)}{" "}
                      <span className="meta">({k.estUsd > 0 ? pct(k.failedUsd / k.estUsd, 0) : "0%"})</span>
                    </td>
                    <td className="num">{k.cpuUtilPct}%</td>
                    <td className="num">{k.memUtilPct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {(kinds.length > topKinds.length || branches.length > 0) && (
            <details className="ops-disclosure">
              <summary>
                <span>All {kinds.length} job kinds &amp; branch classes</span>
                <span className="ops-disclosure-hint">
                  {branches.map(b => `${b.class}: ${usd(b.estUsd, 0)}`).join(" · ")}
                </span>
              </summary>
              <div className="ops-disclosure-body" style={{ display: "grid", gap: 18 }}>
                {kinds.length > topKinds.length && (
                  <div className="ops-table-wrap">
                    <table className="ops-table">
                      <thead>
                        <tr>
                          <th>Job kind</th>
                          <th className="num">Jobs</th>
                          <th>Estimated</th>
                          <th className="num">Failed $</th>
                          <th className="num">CPU</th>
                          <th className="num">Mem</th>
                        </tr>
                      </thead>
                      <tbody>
                        {kinds.map(k => (
                          <tr key={k.kind}>
                            <td>
                              <code>{k.kind}</code>
                            </td>
                            <td className="num">{count(k.jobs)}</td>
                            <td>{usd(k.estUsd)}</td>
                            <td className="num">{usd(k.failedUsd)}</td>
                            <td className="num">{k.cpuUtilPct}%</td>
                            <td className="num">{k.memUtilPct}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {branches.length > 0 && (
                  <div className="ops-table-wrap">
                    <table className="ops-table">
                      <thead>
                        <tr>
                          <th>Branch class</th>
                          <th className="num">Jobs</th>
                          <th>Estimated</th>
                          <th className="num">Share</th>
                        </tr>
                      </thead>
                      <tbody>
                        {branches.map(b => (
                          <tr key={b.class}>
                            <td>
                              <strong>{b.class}</strong>
                            </td>
                            <td className="num">{count(b.jobs)}</td>
                            <td>
                              <span className="ops-meter">
                                <span>{usd(b.estUsd)}</span>
                                <span className="ops-meter-rail" aria-hidden="true">
                                  <i style={{ width: `${Math.max(3, (100 * b.estUsd) / maxBranchUsd)}%` }} />
                                </span>
                              </span>
                            </td>
                            <td className="num">{pct(h && h.estTotal > 0 ? b.estUsd / h.estTotal : null, 1)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </details>
          )}
        </section>
      )}

      {summary && !h?.days.length && !kinds.length && (
        <Empty>No Modal compute activity recorded in the last {days} days.</Empty>
      )}
    </>
  );
}
