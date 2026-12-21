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

const COMPUTE_METRICS: readonly CurveMetric[] = [
  "estUsd",
  "usdPerJob",
  "failedUsd",
  "failedUsdPct",
  "cpuUtilPct",
  "memOverPct",
  "meanWallS",
  "fullSuiteRuns",
];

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
  const W = 640, H = 210, L = 48, R = 12, T = 14, B = 28;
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
    <div className="panel pad">
      <div className="ops-chart-legend">
        <strong style={{ color: "var(--ink)" }}>Daily Modal spend ({days.length} UTC days)</strong>
        <span>
          <i className="ops-swatch" style={{ background: "var(--accent)" }} />
          Estimated from traces
        </span>
        <span>
          <i className="ops-swatch" style={{ background: "var(--amber)" }} />
          Billed by Modal
        </span>
        <span>
          <span
            aria-hidden="true"
            style={{
              display: "inline-block",
              width: 14,
              borderTop: "2px dashed var(--muted)",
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
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeOpacity={v === 0 ? 1 : 0.6} />
            <text x={L - 7} y={y(v)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="var(--muted)">
              {usd(v, 0)}
            </text>
          </g>
        ))}
        {days.map((d, i) => {
          const cx = L + slot * i + slot / 2;
          const bars: [string, number | null, string][] = [
            ["var(--accent)", d.jobs === 0 && d.estUsd === 0 ? null : d.estUsd, "estimated"],
            ["var(--amber)", d.billedUsd, "billed"],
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
          strokeOpacity={0.75}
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
}: {
  curves?: CurvesData;
  summary?: SummaryData;
  days: WindowDays;
}) {
  if (!curves && !summary) return <Skeleton />;

  const todaySpend = curves ? computePeriods(curves).days.at(-1)?.point?.estUsd : undefined;
  const cap = curves?.budget.modalDailyUsd ?? summary?.budget.modalDailyUsd ?? 10;
  const h = summary ? modalHeadline(summary) : null;
  const kinds = summary ? [...summary.modal.byKind].sort((a, b) => b.estUsd - a.estUsd) : [];
  const branches = summary ? [...summary.modal.byBranchClass].sort((a, b) => b.estUsd - a.estUsd) : [];
  const maxKindUsd = Math.max(1e-9, ...kinds.map(k => k.estUsd));
  const maxBranchUsd = Math.max(1e-9, ...branches.map(b => b.estUsd));

  return (
    <>
      <div className="ops-toolbar">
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
          <span className="meta">
            {h.daysOver > 0
              ? `${h.daysOver} of ${h.days.length} observed UTC days exceeded the ${usd(h.budget, 0)} cap`
              : `No observed UTC day exceeded the ${usd(h.budget, 0)} cap`}
          </span>
        )}
      </div>

      <div className="ops-kpis cols-5">
        <div className="ops-kpi">
          <div className="ops-kpi-label">Today (PT) vs cap</div>
          <div className={`ops-kpi-value${todaySpend != null && todaySpend > cap ? " is-amber" : ""}`}>
            {formatCurveValue(todaySpend, "$")}
          </div>
          {todaySpend != null && (
            <div className="ops-progress" style={{ marginTop: 4 }}>
              <i
                className={todaySpend > cap ? "is-amber" : undefined}
                style={{ width: `${Math.min(100, (100 * todaySpend) / cap)}%` }}
              />
            </div>
          )}
          <div className="ops-kpi-note">of {usd(cap)} daily cap</div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Estimated ({days}d)</div>
          <div className="ops-kpi-value">{h ? usd(h.estTotal) : "—"}</div>
          <div className="ops-kpi-note">{h ? `${count(h.jobs)} traced jobs` : "Loading…"}</div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Billed by Modal</div>
          <div className="ops-kpi-value">{h ? (h.billedTotal !== null ? usd(h.billedTotal) : "none yet") : "—"}</div>
          <div className="ops-kpi-note">
            {h ? (h.billedDays ? `${h.billedDays} day${h.billedDays === 1 ? "" : "s"} billed` : "no bill in window") : "Loading…"}
          </div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Spent on failed jobs</div>
          <div className={`ops-kpi-value${(h?.failedShare ?? 0) >= 0.2 ? " is-amber" : ""}`}>
            {h ? pct(h.failedShare, 1) : "—"}
          </div>
          <div className="ops-kpi-note">
            {h ? `${usd(h.failedUsd)} across ${count(h.failedJobs)} failed jobs` : "Loading…"}
          </div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Interrupted runs</div>
          <div className="ops-kpi-value">{h ? count(h.interrupted) : "—"}</div>
          <div className="ops-kpi-note">runs without a written summary</div>
        </div>
      </div>

      {curves && (
        <OpsCurvesTable
          data={curves}
          only={COMPUTE_METRICS}
          title="Hourly & 14-day compute curves"
          note="Each sparkline starts at zero and scales to its own peak. Medians require at least four active hours. A dollar total regresses only when both total spend and rate exceed their medians by more than 25%."
        />
      )}

      {h && h.days.length > 0 && (
        <section>
          <div className="ops-section-head">
            <h2>Daily spend &amp; resource utilization</h2>
            <span className="meta">UTC billing days · last {days} days</span>
          </div>
          <DailySpendChart days={h.days} budget={h.budget} />
          {h.untracedBilledDays > 0 && (
            <p className="meta" style={{ marginTop: 8 }}>
              {h.untracedBilledDays === 1 ? "One day was" : `${h.untracedBilledDays} days were`} billed with no traced
              jobs; that compute ran outside runner traces.
            </p>
          )}
          <div className="panel ops-table-wrap" style={{ marginTop: 14 }}>
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Day (UTC)</th>
                  <th className="num">Estimated</th>
                  <th className="num">Billed</th>
                  <th className="num">Jobs</th>
                  <th className="num">Failed</th>
                  <th className="num">Failed $</th>
                  <th className="num">CPU used</th>
                  <th className="num">Mem used</th>
                  <th className="num">Interrupted</th>
                </tr>
              </thead>
              <tbody>
                {[...h.days].reverse().map(d => (
                  <tr key={d.day}>
                    <td>
                      <strong>{shortDay(d.day)}</strong>{" "}
                      {dayCost(d) > h.budget && <span className="ops-status is-regressed">over cap</span>}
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
        </section>
      )}

      {summary && (kinds.length > 0 || branches.length > 0) && (
        <section>
          <div className="ops-section-head">
            <h2>Where the compute went</h2>
            <span className="meta">
              Weighted CPU and peak RSS utilization vs requested capacity · last {days} days
            </span>
          </div>
          <div className="ops-cards cols-2">
            <div className="panel ops-table-wrap">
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

            <div className="panel ops-table-wrap" style={{ alignSelf: "start" }}>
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
                  {branches.map(b => {
                    const share = h && h.estTotal > 0 ? b.estUsd / h.estTotal : null;
                    return (
                      <tr key={b.class}>
                        <td>
                          <strong>{b.class}</strong>
                        </td>
                        <td className="num">{count(b.jobs)}</td>
                        <td>
                          <span className="ops-meter">
                            <span>{usd(b.estUsd)}</span>
                            <span className="ops-meter-rail" aria-hidden="true">
                              <i className="is-blue" style={{ width: `${Math.max(3, (100 * b.estUsd) / maxBranchUsd)}%` }} />
                            </span>
                          </span>
                        </td>
                        <td className="num">{pct(share, 1)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {summary && !h?.days.length && !kinds.length && (
        <Empty>No Modal compute activity recorded in the last {days} days.</Empty>
      )}
    </>
  );
}
