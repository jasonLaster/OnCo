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
  const { snapshot, reading } = data;
  const rust = data.overPace ? " is-rust" : "";
  const rate = (n: number | null) => (n === null ? "—" : `${n.toFixed(2)} GB/h`);
  const left = data.hoursLeft === null ? null : data.hoursLeft < 72 ? `${Math.round(data.hoursLeft)} hours` : `${Math.round(data.hoursLeft / 24)} days`;
  const daily = [...new Set(data.days.map(r => r.day))].sort().reverse();
  const bytesOn = (day: string) => data.days.filter(r => r.day === day).reduce((n, r) => n + r.bytes, 0);
  const largest = Math.max(1, ...daily.map(bytesOn));
  const month = data.days.filter(r => r.day >= data.periodStart);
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
          <div className="ops-metric-label">Database I/O, {data.periodStart} to {data.periodEnd} (UTC)</div>
          <div className={`ops-metric-value${rust}`}>{data.usedGb === null ? "—" : `${Math.round(data.usedGb)} GB`}</div>
          <div className="ops-metric-note">
            {reading ? `Dashboard read ${Math.round(reading.ioGb)} GB, ${whenPt(reading.collectedAt)}; estimated since` : "No dashboard reading this period"}
          </div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">On-demand vs limit, estimated</div>
          <div className={`ops-metric-value${rust}`}>{data.usedUsd === null ? "—" : usd(data.usedUsd)}</div>
          {data.usedUsd !== null && (
            <div className="ops-progress" style={{ marginTop: 4 }}>
              <i className={data.overPace ? "is-rust" : undefined} style={{ width: `${Math.min(100, (100 * data.usedUsd) / data.limitUsd)}%` }} />
            </div>
          )}
          <div className="ops-metric-note">
            of {usd(data.limitUsd, 0)}; {data.includedGb} GB included, then {usd(data.usdPerGb)} a GB
          </div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">Current rate</div>
          <div className={`ops-metric-value${rust}`}>{rate(data.gbPerHour)}</div>
          <div className="ops-metric-note">
            {left ? `Limit reached in about ${left}. ` : ""}
            {data.safeGbPerHour === null ? "" : `${rate(data.safeGbPerHour)} lasts the period.`}
          </div>
        </div>
      </div>

      <p className="ops-meta">
        {data.gbPerHour === null
          ? "No rate yet: too little of the log has been sampled."
          : `Rate from ${data.sampledHours.toFixed(1)} hours of the deployment's log in the last day. Gaps between samples are assumed to run at the same rate.`}{" "}
        {data.projectedUsd === null ? "" : `At that rate the period ends near ${usd(data.projectedUsd, 0)} on demand. `}
        This is not an invoice. Crossing the limit disables the team&apos;s projects, the live site included.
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
                <tr><th>Downloaded this period, by source</th><th className="num">Downloads</th><th className="num">Payload</th></tr>
              </thead>
              <tbody>
                {sources.map(s => (
                  <tr key={s.source}>
                    <td>{s.label}</td>
                    <td className="num">{s.downloads || "—"}</td>
                    <td className="num">{s.bytes ? gb(s.bytes) : "none recorded"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ops-box ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr><th>Day (PT)</th><th>Payload downloaded</th></tr>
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
                  </tr>
                ))}
                {daily.length === 0 && <tr><td colSpan={2}>No days collected.</td></tr>}
              </tbody>
            </table>
          </div>

          <div className="ops-box ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr><th>Heaviest functions, measured</th><th className="num">Calls</th><th className="num">Cached</th><th className="num">Database I/O</th><th className="num">Returned</th></tr>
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
                Database I/O is what Convex bills: reads that miss its query cache, and writes. Download payloads are
                larger, because a cached result reads nothing, so they show who is downloading, not what it costs. The
                figure is a dashboard reading, copied by hand, plus the sampled rate since. Convex has no usage API.
                {snapshot && !snapshot.ci ? " CI could not be read in the last collection." : ""} Collected at most hourly
                from logs and GitHub without reading Convex data; loading this panel reads about {gb(data.readBytes)} when
                not cached.
              </p>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
