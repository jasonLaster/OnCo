import { useEffect, useState } from "react";
import { count } from "../format";
import { setParams } from "../router";
import { Empty, SearchBox, Skeleton } from "../ui";
import {
  FEEDBACK_AREAS,
  FEEDBACK_SEVERITIES,
  FEEDBACK_STATUS_LABEL,
  FEEDBACK_STATUS_ORDER,
  filterFeedback,
  shortDay,
  tallyBy,
  type FeedbackStatus,
  type SummaryData,
} from "./opsModel";

export function OpsFeedbackPage({
  summary,
  params,
}: {
  summary?: SummaryData;
  params?: URLSearchParams;
}) {
  const urlQ = params?.get("q") ?? "";
  const rawStatus = params?.get("status") ?? "all";
  const status: "all" | FeedbackStatus = FEEDBACK_STATUS_ORDER.includes(rawStatus as FeedbackStatus)
    ? (rawStatus as FeedbackStatus)
    : "all";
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
  const filtered = filterFeedback(items, { status, area, severity, q });
  const byArea = tallyBy(items, "area");
  const bySeverity = tallyBy(items, "severity");
  const maxArea = Math.max(1, ...byArea.map(x => x.count));
  const hasFilter = status !== "all" || area !== "all" || severity !== "all" || q.trim().length > 0;

  return (
    <>
      <div className="ops-kpis cols-5">
        {FEEDBACK_STATUS_ORDER.map(s => {
          const n = byStatus[s] ?? 0;
          const active = status === s;
          return (
            <button
              key={s}
              type="button"
              className="ops-kpi"
              aria-pressed={active}
              onClick={() => setParams({ status: active ? undefined : s })}
              style={{
                textAlign: "left",
                borderColor: active ? "var(--accent)" : undefined,
                background: active ? "var(--wash)" : undefined,
              }}
            >
              <span className="ops-kpi-label">{FEEDBACK_STATUS_LABEL[s]}</span>
              <span className={`ops-kpi-value${s === "open" && n > 0 ? " is-amber" : s === "done" ? " is-accent" : ""}`}>
                {count(n)}
              </span>
              <span className="ops-kpi-note">all-time count</span>
            </button>
          );
        })}
      </div>

      <div className="ops-cards cols-2">
        <div className="ops-card">
          <div className="ops-card-head">
            <span className="ops-card-title">Recent items by area</span>
            <span className="meta">latest {count(items.length)} items</span>
          </div>
          <div className="ops-bars">
            {byArea.map(row => (
              <div key={row.label} className="ops-bar-row">
                <button
                  type="button"
                  className="text ops-bar-label"
                  style={{ justifyContent: "flex-start" }}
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
        </div>

        <div className="ops-card">
          <div className="ops-card-head">
            <span className="ops-card-title">Recent items by severity</span>
            <span className="meta">click to filter</span>
          </div>
          <div className="ops-bars">
            {FEEDBACK_SEVERITIES.map(sev => {
              const n = bySeverity.find(x => x.label === sev)?.count ?? 0;
              return (
                <div key={sev} className="ops-bar-row">
                  <button
                    type="button"
                    className="text ops-bar-label"
                    style={{ justifyContent: "flex-start" }}
                    onClick={() => setParams({ severity: severity === sev ? undefined : sev })}
                  >
                    {sev}
                  </button>
                  <div className="ops-bar-track">
                    <i
                      className={sev === "high" ? "is-amber" : sev === "medium" ? "is-blue" : undefined}
                      style={{ width: `${items.length ? Math.max(n ? 4 : 0, (100 * n) / items.length) : 0}%` }}
                    />
                  </div>
                  <strong>{count(n)}</strong>
                </div>
              );
            })}
          </div>
          <p className="meta" style={{ marginTop: 4 }}>
            Private observations, proposals, and source models are scrubbed at the public boundary; only public titles,
            expected savings, commits, and measured effects are displayed here.
          </p>
        </div>
      </div>

      <section>
        <div className="ops-section-head">
          <h2>
            Feedback queue · {count(filtered.length)} shown
            {hasFilter ? ` of ${count(items.length)}` : ""}
          </h2>
          {hasFilter && (
            <button
              type="button"
              className="subtle"
              onClick={() => {
                setQ("");
                setParams({ status: undefined, area: undefined, severity: undefined, q: undefined });
              }}
            >
              Reset filters
            </button>
          )}
        </div>

        <div className="panel pad" style={{ display: "grid", gap: 12, marginBottom: 14 }}>
          <SearchBox
            value={q}
            onChange={val => {
              setQ(val);
              setParams({ q: val.trim() || undefined });
            }}
            placeholder="Filter by title, measured effect, commit SHA, area…"
          />
          <div className="ops-toolbar">
            <div className="ops-pills" role="group" aria-label="Status">
              {(["all", ...FEEDBACK_STATUS_ORDER] as const).map(s => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={status === s}
                  onClick={() => setParams({ status: s === "all" ? undefined : s })}
                >
                  {s === "all" ? "All statuses" : FEEDBACK_STATUS_LABEL[s]}
                </button>
              ))}
            </div>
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
          </div>
        </div>

        {filtered.length === 0 ? (
          <Empty>No feedback items match these filters.</Empty>
        ) : (
          <ul className="ops-fb-list">
            {filtered.map(item => (
              <li key={item.id} className="ops-fb-item">
                <div className="ops-fb-meta">
                  <span className={`ops-status is-${item.status}`}>{FEEDBACK_STATUS_LABEL[item.status] ?? item.status}</span>
                  <span className={`ops-status is-${item.severity}`}>{item.severity}</span>
                  <code>{item.area}</code>
                  <span>filed {shortDay(item.createdAt)}</span>
                  <code style={{ marginLeft: "auto" }}>{item.id}</code>
                </div>
                <div className="ops-fb-title">{item.title}</div>
                {(item.expectedSaving || item.status === "done" || item.resolvedBy || item.evidenceRef) && (
                  <dl className="ops-fb-dl">
                    {item.expectedSaving && (
                      <>
                        <dt>Expected</dt>
                        <dd>{item.expectedSaving}</dd>
                      </>
                    )}
                    {item.status === "done" && (
                      <>
                        <dt>Measured</dt>
                        <dd>{item.measuredEffect ?? "Not measured yet."}</dd>
                      </>
                    )}
                    {item.status !== "done" && item.measuredEffect && (
                      <>
                        <dt>Progress</dt>
                        <dd>{item.measuredEffect}</dd>
                      </>
                    )}
                    {item.resolvedBy && (
                      <>
                        <dt>Resolved by</dt>
                        <dd>
                          <code>{item.resolvedBy}</code>
                        </dd>
                      </>
                    )}
                    {item.evidenceRef && (
                      <>
                        <dt>Evidence</dt>
                        <dd>{item.evidenceRef}</dd>
                      </>
                    )}
                  </dl>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
