import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { count } from "../format";
import { setParams } from "../router";
import { Empty, Skeleton } from "../ui";
import {
  FEEDBACK_AREAS,
  FEEDBACK_SEVERITIES,
  FEEDBACK_STATUS_LABEL,
  FEEDBACK_STATUS_ORDER,
  filterFeedback,
  shortDay,
  sortFeedback,
  tallyBy,
  type FeedbackStatus,
  type SummaryData,
} from "./opsModel";

type StatusView = "active" | "all" | FeedbackStatus;

export function OpsFeedbackPage({
  summary,
  params,
}: {
  summary?: SummaryData;
  params?: URLSearchParams;
}) {
  const urlQ = params?.get("q") ?? "";
  const rawStatus = params?.get("status") ?? "active";
  const statusView: StatusView =
    rawStatus === "active" || rawStatus === "all" || FEEDBACK_STATUS_ORDER.includes(rawStatus as FeedbackStatus)
      ? (rawStatus as StatusView)
      : "active";
  const rawArea = params?.get("area") ?? "all";
  const area = (FEEDBACK_AREAS as readonly string[]).includes(rawArea) ? rawArea : "all";
  const rawSeverity = params?.get("severity") ?? "all";
  const severity = (FEEDBACK_SEVERITIES as readonly string[]).includes(rawSeverity) ? rawSeverity : "all";

  const [q, setQ] = useState(urlQ);
  useEffect(() => {
    setQ(urlQ);
  }, [urlQ]);

  if (!summary) return <Skeleton />;

  const { byStatus, items } = summary.feedback;
  const openCount = byStatus.open ?? 0;
  const inProgressCount = byStatus.in_progress ?? 0;
  const triagedCount = byStatus.triaged ?? 0;
  const activeTotal = openCount + inProgressCount + triagedCount;
  const doneCount = byStatus.done ?? 0;

  const baseList =
    statusView === "active"
      ? sortFeedback(items).filter(i => i.status === "open" || i.status === "triaged" || i.status === "in_progress")
      : items;
  const filtered = filterFeedback(baseList, {
    status: statusView === "active" || statusView === "all" ? "all" : statusView,
    area,
    severity,
    q,
  });

  const byArea = tallyBy(items, "area");
  const bySeverity = tallyBy(items, "severity");
  const maxArea = Math.max(1, ...byArea.map(x => x.count));
  const hasSecondaryFilter = area !== "all" || severity !== "all" || q.trim().length > 0;

  return (
    <>
      <div className="ops-strip">
        <div className="ops-metric">
          <div className="ops-metric-label">Open</div>
          <div className={`ops-metric-value${openCount > 0 ? " is-rust" : ""}`}>{count(openCount)}</div>
          <div className="ops-metric-note">waiting for triage</div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">In progress</div>
          <div className="ops-metric-value">{count(inProgressCount)}</div>
          <div className="ops-metric-note">{triagedCount ? `${count(triagedCount)} triaged` : "active fixes"}</div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">Done</div>
          <div className="ops-metric-value is-blue">{count(doneCount)}</div>
          <div className="ops-metric-note">resolved with effect logged</div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">Rejected</div>
          <div className="ops-metric-value">{count(byStatus.rejected ?? 0)}</div>
          <div className="ops-metric-note">all-time closed</div>
        </div>
      </div>

      <div className="ops-controls">
        <div className="ops-pills" role="group" aria-label="Feedback view">
          {(
            [
              ["active", `Active (${count(activeTotal)})`],
              ["open", `Open (${count(openCount)})`],
              ["in_progress", `In progress (${count(inProgressCount)})`],
              ["done", `Done (${count(doneCount)})`],
              ["all", `All recent (${count(items.length)})`],
            ] as const
          ).map(([id, text]) => (
            <button
              key={id}
              type="button"
              aria-pressed={statusView === id}
              onClick={() => setParams({ status: id === "active" ? undefined : id })}
            >
              {text}
            </button>
          ))}
        </div>
        {hasSecondaryFilter && (
          <button
            type="button"
            className="ops-action-btn"
            onClick={() => {
              setQ("");
              setParams({ area: undefined, severity: undefined, q: undefined });
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      <details className="ops-disclosure" open={hasSecondaryFilter}>
        <summary>
          <span>Filter by area, severity, or keyword</span>
          <span className="ops-disclosure-hint">
            {hasSecondaryFilter
              ? [area !== "all" && area, severity !== "all" && severity, q.trim() && `"${q.trim()}"`].filter(Boolean).join(" · ")
              : "Search titles, commits, and measured effects"}
          </span>
        </summary>
        <div className="ops-disclosure-body" style={{ display: "grid", gap: 12 }}>
          <label className="ops-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={q}
              placeholder="Search title, measured effect, commit SHA…"
              onChange={e => {
                setQ(e.target.value);
                setParams({ q: e.target.value.trim() || undefined });
              }}
            />
          </label>
          <div className="ops-controls">
            <div className="ops-pills" role="group" aria-label="Area">
              {(["all", ...FEEDBACK_AREAS] as const).map(a => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={area === a}
                  onClick={() => setParams({ area: a === "all" ? undefined : a })}
                >
                  {a === "all" ? "All areas" : a}
                </button>
              ))}
            </div>
            <div className="ops-pills" role="group" aria-label="Severity">
              {(["all", ...FEEDBACK_SEVERITIES] as const).map(s => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={severity === s}
                  onClick={() => setParams({ severity: s === "all" ? undefined : s })}
                >
                  {s === "all" ? "All severities" : s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </details>

      <section>
        <div className="ops-sec-head">
          <h2>
            {statusView === "active"
              ? `Active queue (${count(filtered.length)})`
              : statusView === "all"
                ? `All recent feedback (${count(filtered.length)})`
                : `${FEEDBACK_STATUS_LABEL[statusView]} (${count(filtered.length)})`}
          </h2>
          {statusView === "active" && (
            <button type="button" className="text" onClick={() => setParams({ status: "done" })}>
              View {count(doneCount)} completed improvements →
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <Empty>
            {statusView === "active" && !hasSecondaryFilter
              ? "No open or in-progress feedback items right now."
              : "No feedback items match these filters."}
          </Empty>
        ) : (
          <ul className="ops-fb-list">
            {filtered.map(item => (
              <li key={item.id} className="ops-fb-item">
                <div className="ops-fb-meta">
                  <span className={`ops-pill is-${item.status}`}>{FEEDBACK_STATUS_LABEL[item.status] ?? item.status}</span>
                  <span className={`ops-pill is-${item.severity}`}>{item.severity}</span>
                  <code>{item.area}</code>
                  <span>filed {shortDay(item.createdAt)}</span>
                  {item.resolvedBy && (
                    <span style={{ marginLeft: "auto" }}>
                      commit <code>{item.resolvedBy}</code>
                    </span>
                  )}
                </div>
                <div className="ops-fb-title">{item.title}</div>
                {(item.expectedSaving || item.measuredEffect || item.evidenceRef) && (
                  <div className="ops-fb-detail">
                    {item.measuredEffect && (
                      <span>
                        <strong>{item.status === "done" ? "Measured:" : "Progress:"}</strong> {item.measuredEffect}
                      </span>
                    )}
                    {item.expectedSaving && (
                      <span>
                        <strong>Expected:</strong> {item.expectedSaving}
                      </span>
                    )}
                    {item.evidenceRef && (
                      <span>
                        <strong>Evidence:</strong> {item.evidenceRef}
                      </span>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <details className="ops-disclosure">
        <summary>
          <span>Distribution by area &amp; severity</span>
          <span className="ops-disclosure-hint">Across latest {count(items.length)} items</span>
        </summary>
        <div className="ops-disclosure-body" style={{ display: "grid", gap: 18 }}>
          <div className="ops-bars">
            {byArea.map(row => (
              <div key={row.label} className="ops-bar-row">
                <button
                  type="button"
                  className="text ops-bar-label"
                  onClick={() => setParams({ area: area === row.label ? undefined : row.label })}
                >
                  {row.label}
                </button>
                <div className="ops-bar-track">
                  <i style={{ width: `${Math.max(4, (100 * row.count) / maxArea)}%` }} />
                </div>
                <strong>{count(row.count)}</strong>
              </div>
            ))}
          </div>
          <div className="ops-bars">
            {FEEDBACK_SEVERITIES.map(sev => {
              const n = bySeverity.find(x => x.label === sev)?.count ?? 0;
              return (
                <div key={sev} className="ops-bar-row">
                  <button
                    type="button"
                    className="text ops-bar-label"
                    onClick={() => setParams({ severity: severity === sev ? undefined : sev })}
                  >
                    {sev}
                  </button>
                  <div className="ops-bar-track">
                    <i
                      className={sev === "high" ? "is-rust" : undefined}
                      style={{ width: `${items.length ? Math.max(n ? 4 : 0, (100 * n) / items.length) : 0}%` }}
                    />
                  </div>
                  <strong>{count(n)}</strong>
                </div>
              );
            })}
          </div>
          <p className="ops-meta">
            Private observations, proposals, and source models are redacted at the public boundary.
          </p>
        </div>
      </details>
    </>
  );
}
