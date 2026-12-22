import { useState } from "react";
import { HOUR_MS, opsSectionPath, usd, whenPt, type ConvexSpend } from "./opsModel";

const SOURCES: readonly [string, string][] = [
  ["publish", "Publish cut read-backs"],
  ["ci", "CI"],
  ["modal", "Modal runs"],
  ["local", "Local checkouts"],
  ["explorer-sync", "Explorer sync"],
];
const INSIGHTS: Record<string, string> = {
  bytesReadLimit: "hit the bytes-read limit",
  bytesReadThreshold: "near the bytes-read limit",
  documentsReadLimit: "hit the documents-read limit",
  documentsReadThreshold: "near the documents-read limit",
  occRetried: "write conflicts retried",
  occFailedPermanently: "write conflicts failed",
};
export const gb = (bytes: number) =>
  bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.round(bytes / 1e3)} KB`;

/** Hosted Convex reads against the monthly spending limit. Every dollar here is an estimate unless it says billed. */
export function OpsConvexPanel({ data, compact = false }: { data?: ConvexSpend; compact?: boolean }) {
  const [openedAt] = useState(() => Date.now());
  if (!data) return null;
  // The query is cached until something is written, so its own `stale` cannot flip once collection stops.
  const stale = data.stale || (!!data.collectedAt && openedAt - Date.parse(data.collectedAt) > 3 * HOUR_MS);
  const { snapshot, billed } = data;
  const rust = data.overPace ? " is-rust" : "";
  // The recent pace, so one bad day is not mistaken for the current rate. Too short a span says nothing.
  const recent = snapshot?.recent && data.collectedAt ? snapshot.recent : null;
  const hours = recent ? (Date.parse(data.collectedAt!) - Date.parse(recent.from)) / HOUR_MS : 0;
  const perDay = recent && hours >= 1 ? ((recent.bytes / 1e9) * data.usdPerGb * 24) / hours : null;
  const [year, monthNumber, date] = data.today.split("-").map(Number);
  const daysLeft = new Date(Date.UTC(year!, monthNumber!, 0)).getUTCDate() - date!;
  const daily = [...new Set(data.days.map(r => r.day))].sort().reverse();
  const bytesOn = (day: string) => data.days.filter(r => r.day === day).reduce((n, r) => n + r.bytes, 0);
  const largest = Math.max(1, ...daily.map(bytesOn));
  const month = data.days.filter(r => r.day.startsWith(data.today.slice(0, 7)));
  const sources = SOURCES.map(([source, label]) => {
    const rows = month.filter(r => r.source === source);
    const bytes = rows.reduce((n, r) => n + r.bytes, 0);
    return { source, label, bytes, downloads: rows.reduce((n, r) => n + r.downloads, 0) };
  }).sort((a, b) => b.bytes - a.bytes);
  const minutes = snapshot?.window
    ? Math.max(1, Math.round((Date.parse(snapshot.window.to) - Date.parse(snapshot.window.from)) / (HOUR_MS / 60)))
    : 0;

  return (
    <section style={{ display: "grid", gap: 12 }} aria-label="Hosted Convex spend">
      <div className="ops-sec-head" style={{ marginBottom: 0 }}>
        <h2>Convex spend</h2>
        <span className="ops-meta">
          {stale && <span className="ops-pill is-regressed">stale</span>}{" "}
          {data.collectedAt ? `Collected ${whenPt(data.collectedAt)}` : "Never collected"} · estimate, not the bill
        </span>
      </div>

      <div className="ops-strip cols-3">
        <div className="ops-metric">
          <div className="ops-metric-label">Today (PT), estimated</div>
          <div className="ops-metric-value">{usd(data.todayUsd)}</div>
          <div className="ops-metric-note">{gb(data.todayBytes)} read</div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">Month to date vs limit</div>
          <div className={`ops-metric-value${rust}`}>{usd(data.monthUsd)}</div>
          <div className="ops-progress" style={{ marginTop: 4 }}>
            <i className={data.overPace ? "is-rust" : undefined}
              style={{ width: `${Math.min(100, (100 * data.monthUsd) / data.limitUsd)}%` }} />
          </div>
          <div className="ops-metric-note">of {usd(data.limitUsd, 0)} a month</div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">Month-end projection</div>
          <div className={`ops-metric-value${rust}`}>{usd(data.projectedUsd, 0)}</div>
          <div className="ops-metric-note">
            {data.overPace ? "Over pace" : "Within pace"} · {usd(data.dailyRateUsd)} a day over the last {data.rateDays === 1 ? "day" : `${data.rateDays} days`}
          </div>
        </div>
      </div>

      {perDay !== null && (
        <p className="ops-meta">
          Recent pace, from {whenPt(recent!.from)} ({Math.round(hours)} hour{Math.round(hours) === 1 ? "" : "s"}):{" "}
          {gb(recent!.bytes)} of downloads, {usd(perDay)} a day. At that rate the month ends near{" "}
          {usd(data.monthUsd + perDay * daysLeft, 0)}. The projection above still counts earlier days in its rate.
        </p>
      )}

      <p className="ops-meta">
        {billed
          ? `Billed, as read from the Convex dashboard ${whenPt(billed.collectedAt)}: ${usd(billed.usd)}${billed.periodStart ? ` since ${billed.periodStart}` : ""}.`
          : "Billed: not recorded. Convex offers no usage or billing API, so the billed figure has to be copied from its dashboard."}
      </p>

      {compact ? (
        <p className="ops-meta">
          <a href={opsSectionPath("compute")}>Sources, days and heaviest functions</a>
        </p>
      ) : (
        <>
          <div className="ops-box ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr><th>Source, this month</th><th className="num">Downloads</th><th className="num">Read</th><th className="num">Estimated</th></tr>
              </thead>
              <tbody>
                {sources.map(s => (
                  <tr key={s.source}>
                    <td>{s.label}</td>
                    <td className="num">{s.downloads || "—"}</td>
                    <td className="num">{s.bytes ? gb(s.bytes) : "none recorded"}</td>
                    <td className="num">{s.bytes ? usd((s.bytes / 1e9) * data.usdPerGb) : "—"}</td>
                  </tr>
                ))}
                <tr>
                  <td>Public readers and function calls</td>
                  <td className="num">—</td>
                  <td className="num">not totalled</td>
                  <td className="num">—</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="ops-box ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr><th>Day (PT)</th><th>Read</th><th className="num">Estimated</th></tr>
              </thead>
              <tbody>
                {daily.slice(0, 14).map(day => (
                  <tr key={day}>
                    <td>{day}</td>
                    <td>
                      <span className="ops-meter">
                        <span>{gb(bytesOn(day))}</span>
                        <span className="ops-meter-rail" aria-hidden="true">
                          <i style={{ width: `${Math.max(1, (100 * bytesOn(day)) / largest)}%` }} />
                        </span>
                      </span>
                    </td>
                    <td className="num">{usd((bytesOn(day) / 1e9) * data.usdPerGb)}</td>
                  </tr>
                ))}
                {daily.length === 0 && <tr><td colSpan={3}>No days collected.</td></tr>}
              </tbody>
            </table>
          </div>

          <div className="ops-box ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr><th>Heaviest functions, measured</th><th className="num">Calls</th><th className="num">Cached</th><th className="num">Database read</th><th className="num">Returned</th></tr>
              </thead>
              <tbody>
                {(snapshot?.functions ?? []).map(f => (
                  <tr key={f.name}>
                    <td><code>{f.name}</code></td>
                    <td className="num">{f.calls}</td>
                    <td className="num">{f.cached}</td>
                    <td className="num">{gb(f.ioBytes)}</td>
                    <td className="num">{gb(f.returnBytes)}</td>
                  </tr>
                ))}
                {!snapshot?.functions.length && <tr><td colSpan={5}>No sample.</td></tr>}
              </tbody>
            </table>
          </div>
          {snapshot?.window && (
            <p className="ops-meta">
              A sample, not a total: the {snapshot.window.executions} executions Convex still held, about {minutes} minute
              {minutes === 1 ? "" : "s"} ending {whenPt(snapshot.window.to)}.
            </p>
          )}

          {!!snapshot?.insights.length && (
            <div className="ops-box ops-table-wrap">
              <table className="ops-table">
                <thead>
                  <tr><th>Convex warnings, last 72 hours</th><th>Problem</th><th className="num">Times</th></tr>
                </thead>
                <tbody>
                  {snapshot.insights.map(i => (
                    <tr key={i.name + i.kind}>
                      <td><code>{i.name}</code></td>
                      <td>{INSIGHTS[i.kind] ?? i.kind}</td>
                      <td className="num">{i.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <details className="ops-disclosure">
            <summary><span>What this counts</span></summary>
            <div className="ops-disclosure-body">
              <p className="ops-meta">
                Dollars are payload bytes at ${data.usdPerGb.toFixed(2)} a GB, the list price of database reads plus egress,
                before anything the plan includes. Database reads can exceed the bytes returned, as the sample above shows.
                Not counted: public readers, writes, storage, function calls, and downloads by checkouts that have since been
                removed. Modal and local figures come from the one computer that collects them.
                {snapshot && !snapshot.ci ? " CI could not be read in the last collection." : ""} Collected at most hourly from
                logs and GitHub without reading Convex data; loading this panel reads about {gb(data.readBytes)} when not cached.
              </p>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
