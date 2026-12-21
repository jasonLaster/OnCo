import {
  computePeriods,
  CURVE_METRICS,
  formatCurveValue,
  HOUR_MS,
  ptHourLabel,
  type CurveMetric,
  type CurvesData,
} from "./opsModel";

type Series = ReturnType<typeof computePeriods>["hours"];

function Sparkline({
  rows,
  metric,
  unit,
  color,
}: {
  rows: Series;
  metric: CurveMetric;
  unit: string;
  color: string;
}) {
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
        <path d="M5 43H245" stroke="var(--hair)" />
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
              <circle key={i} cx={p.x} cy={p.y} r={i === points.length - 1 ? 3.5 : 2.2} fill={color}>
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

export function OpsCurvesTable({
  data,
  only,
  title,
  note,
}: {
  data: CurvesData;
  only?: readonly CurveMetric[];
  title?: string;
  note?: string;
}) {
  const { hours, days, start } = computePeriods(data);
  const current = hours.at(-1)?.point;
  const checks = new Map(data.check.map(v => [v.key, v]));
  const rows = only ? CURVE_METRICS.filter(([k]) => only.includes(k)) : CURVE_METRICS;

  return (
    <section>
      {title && (
        <div className="ops-sec-head">
          <h2>{title}</h2>
          <span className="ops-meta">Current partial hour vs 24h active-hour median · PT</span>
        </div>
      )}
      <div className="ops-box">
        <div className="ops-grid ops-head">
          <b>Metric</b>
          <div>
            Current hour
            <div className="meta">{ptHourLabel(start)} · partial</div>
          </div>
          <div>24h active median</div>
          <div>
            Last 24 hours
            <div className="meta">
              {ptHourLabel(start - 23 * HOUR_MS)} to {ptHourLabel(start)}
            </div>
          </div>
          <div>
            Last 14 days
            <div className="meta">
              {days[0]!.label} to {days.at(-1)!.label}
            </div>
          </div>
        </div>
        {rows.map(([key, label, unit]) => {
          const check = checks.get(key);
          const median = check && check.samples >= 4 ? check.median24 : null;
          return (
            <div key={key} className="ops-grid">
              <b>{label}</b>
              <div>
                <span className="ops-small meta">{ptHourLabel(start)} · partial</span>
                <b>{formatCurveValue(current?.[key], unit)}</b>
                {check && (
                  <div style={{ marginTop: 3 }}>
                    <span className={`ops-pill is-${check.status}`}>{check.status}</span>
                  </div>
                )}
              </div>
              <div>
                <span className="ops-small meta">24h active median</span>
                {formatCurveValue(median, unit)}
                {check && (
                  <div className="meta">
                    {check.samples} active {check.samples === 1 ? "hour" : "hours"}
                  </div>
                )}
              </div>
              <div className="ops-plot">
                <span className="ops-small meta">Last 24 hours · PT</span>
                <Sparkline
                  rows={hours.slice(1)}
                  metric={key}
                  unit={unit}
                  color={check?.status === "regressed" ? "var(--rust)" : "var(--blue)"}
                />
              </div>
              <div className="ops-plot">
                <span className="ops-small meta">
                  {days[0]!.label} to {days.at(-1)!.label}
                </span>
                <Sparkline rows={days} metric={key} unit={unit} color="var(--dim)" />
              </div>
            </div>
          );
        })}
      </div>
      {note && (
        <p className="ops-meta" style={{ marginTop: 8 }}>
          {note}
        </p>
      )}
    </section>
  );
}
