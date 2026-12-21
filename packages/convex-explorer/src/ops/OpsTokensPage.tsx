import { count } from "../format";
import { setParams } from "../router";
import { Empty, Skeleton } from "../ui";
import { OpsCurvesTable } from "./OpsCurvesTable";
import {
  formatTokens,
  pct,
  shortDay,
  tokensByDay,
  tokensByModel,
  tokenTotals,
  usdSmall,
  WINDOW_OPTIONS,
  type CurvesData,
  type DailyTokenTotal,
  type SummaryData,
  type WindowDays,
} from "./opsModel";

function niceMax(v: number): number {
  const p = 10 ** Math.floor(Math.log10(Math.max(v, 1)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function DailyTokensChart({ days }: { days: DailyTokenTotal[] }) {
  if (!days.length) return null;
  const W = 640, H = 205, L = 58, R = 12, T = 14, B = 28;
  const top = niceMax(Math.max(1, ...days.map(d => d.total)) * 1.08);
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  const slot = (W - L - R) / days.length;
  const bw = Math.max(8, Math.min(34, slot - 10));
  const every = days.length > 16 ? 4 : days.length > 9 ? 2 : 1;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => top * f);
  const summary = days.map(d => `${shortDay(d.day)}: ${formatTokens(d.total)} total`).join("; ");

  return (
    <div className="panel pad">
      <div className="ops-chart-legend">
        <strong style={{ color: "var(--ink)" }}>Daily token volume ({days.length} active days)</strong>
        <span>
          <i className="ops-swatch" style={{ background: "var(--blue)" }} />
          Cache reads
        </span>
        <span>
          <i className="ops-swatch" style={{ background: "var(--accent)" }} />
          Uncached input
        </span>
        <span>
          <i className="ops-swatch" style={{ background: "var(--amber)" }} />
          Output
        </span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="ops-svg-chart"
        role="img"
        aria-label={`Daily token usage stacked by cache reads, uncached input, and output. ${summary}.`}
      >
        {ticks.map(v => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeOpacity={v === 0 ? 1 : 0.6} />
            <text x={L - 7} y={y(v)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="var(--muted)">
              {formatTokens(v)}
            </text>
          </g>
        ))}
        {days.map((d, i) => {
          const x = L + slot * i + (slot - bw) / 2;
          const hCache = y(0) - y(d.cacheRead);
          const hUncached = y(0) - y(d.uncached);
          const hOutput = y(0) - y(d.output);
          const yCache = y(d.cacheRead);
          const yUncached = yCache - hUncached;
          const yOutput = yUncached - hOutput;
          return (
            <g key={d.day}>
              {hCache > 0 && (
                <rect x={x} y={yCache} width={bw} height={hCache} fill="var(--blue)">
                  <title>{`${shortDay(d.day)} cache reads: ${formatTokens(d.cacheRead)}`}</title>
                </rect>
              )}
              {hUncached > 0 && (
                <rect x={x} y={yUncached} width={bw} height={hUncached} fill="var(--accent)">
                  <title>{`${shortDay(d.day)} uncached input: ${formatTokens(d.uncached)}`}</title>
                </rect>
              )}
              {hOutput > 0 && (
                <rect x={x} y={yOutput} width={bw} height={hOutput} fill="var(--amber)">
                  <title>{`${shortDay(d.day)} output: ${formatTokens(d.output)}`}</title>
                </rect>
              )}
              {i % every === (days.length - 1) % every && (
                <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--muted)">
                  {shortDay(d.day)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function OpsTokensPage({
  curves,
  summary,
  days,
}: {
  curves?: CurvesData;
  summary?: SummaryData;
  days: WindowDays;
}) {
  if (!curves && !summary) return <Skeleton />;

  const totals = summary ? tokenTotals(summary) : null;
  const models = summary ? tokensByModel(summary) : [];
  const daily = summary ? tokensByDay(summary) : [];
  const tasks = summary
    ? [...summary.tokens.byTaskKind].sort((a, b) => b.uncached + b.cacheRead + b.output - (a.uncached + a.cacheRead + a.output))
    : [];
  const maxModelTokens = Math.max(1, ...models.map(m => m.total));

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
        {totals && (
          <span className="meta">
            {count(totals.requests)} recorded requests across {count(totals.tasks)} ledger tasks
          </span>
        )}
      </div>

      <div className="ops-kpis cols-5">
        <div className="ops-kpi">
          <div className="ops-kpi-label">Tokens / verified result</div>
          <div className="ops-kpi-value is-accent">
            {summary ? formatTokens(summary.yield.tokensPerVerifiedResult) : "—"}
          </div>
          <div className="ops-kpi-note">includes cache reads and output</div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Modal $ / verified result</div>
          <div className="ops-kpi-value">{summary ? usdSmall(summary.yield.costPerVerifiedResultUsd) : "—"}</div>
          <div className="ops-kpi-note">traced Modal spend across window</div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Total tokens ({days}d)</div>
          <div className="ops-kpi-value">{totals ? formatTokens(totals.total) : "—"}</div>
          <div className="ops-kpi-note">
            {totals ? `${formatTokens(totals.uncached)} uncached · ${formatTokens(totals.output)} out` : "Loading…"}
          </div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Cache read share</div>
          <div className="ops-kpi-value">{totals ? pct(totals.cacheHitShare, 1) : "—"}</div>
          <div className="ops-kpi-note">
            {totals ? `${formatTokens(totals.cacheRead)} cached input tokens` : "Loading…"}
          </div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Verified results</div>
          <div className="ops-kpi-value">{totals ? count(totals.verifiedResults) : "—"}</div>
          <div className="ops-kpi-note">
            {totals ? `${pct(totals.verifyShare, 1)} of ${count(totals.resultsAdded)} added` : "Loading…"}
          </div>
        </div>
      </div>

      {curves && (
        <OpsCurvesTable
          data={curves}
          only={["tokensPerVerified"]}
          title="Token efficiency trend"
          note="Hourly and 14-day Pacific trend for total tokens (including cache reads) divided by verified results from runs with verification records."
        />
      )}

      {daily.length > 0 && (
        <section>
          <div className="ops-section-head">
            <h2>Daily token breakdown</h2>
            <span className="meta">Aggregated across providers and models · UTC days</span>
          </div>
          <DailyTokensChart days={daily} />
        </section>
      )}

      {models.length > 0 && (
        <section>
          <div className="ops-section-head">
            <h2>By provider &amp; model</h2>
            <span className="meta">Heaviest total volume first · allow-listed models</span>
          </div>
          <div className="panel ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Provider</th>
                  <th>Model</th>
                  <th className="num">Requests</th>
                  <th className="num">Uncached input</th>
                  <th className="num">Cache reads</th>
                  <th className="num">Output</th>
                  <th className="num">Cache share</th>
                  <th>Total volume</th>
                </tr>
              </thead>
              <tbody>
                {models.map(m => (
                  <tr key={`${m.provider}/${m.model}`}>
                    <td>{m.provider}</td>
                    <td>
                      <code>{m.model}</code>
                    </td>
                    <td className="num">{m.requests ? count(m.requests) : "not recorded"}</td>
                    <td className="num">{formatTokens(m.uncached)}</td>
                    <td className="num">{formatTokens(m.cacheRead)}</td>
                    <td className="num">{formatTokens(m.output)}</td>
                    <td className="num">{pct(m.cacheHitShare, 1)}</td>
                    <td>
                      <span className="ops-meter">
                        <span>{formatTokens(m.total)}</span>
                        <span className="ops-meter-rail" aria-hidden="true">
                          <i style={{ width: `${Math.max(3, (100 * m.total) / maxModelTokens)}%` }} />
                        </span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tasks.length > 0 && (
        <section>
          <div className="ops-section-head">
            <h2>By task kind</h2>
            <span className="meta">Ledger runs grouped by task classification</span>
          </div>
          <div className="panel ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Task kind</th>
                  <th className="num">Tasks</th>
                  <th className="num">Uncached</th>
                  <th className="num">Cache reads</th>
                  <th className="num">Output</th>
                  <th className="num">Results added</th>
                  <th className="num">Verified</th>
                  <th className="num">Tokens / verified</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map(t => {
                  const total = t.uncached + t.cacheRead + t.output;
                  const perVerified = t.verifiedResults > 0 ? total / t.verifiedResults : null;
                  return (
                    <tr key={t.kind}>
                      <td>
                        <code>{t.kind}</code>
                      </td>
                      <td className="num">{count(t.tasks)}</td>
                      <td className="num">{formatTokens(t.uncached)}</td>
                      <td className="num">{formatTokens(t.cacheRead)}</td>
                      <td className="num">{formatTokens(t.output)}</td>
                      <td className="num">{count(t.resultsAdded)}</td>
                      <td className="num">{count(t.verifiedResults)}</td>
                      <td className="num">{perVerified !== null ? formatTokens(perVerified) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {summary && !models.length && !tasks.length && (
        <Empty>No token usage recorded in the last {days} days.</Empty>
      )}
    </>
  );
}
