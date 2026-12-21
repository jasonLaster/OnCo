import { useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import type { OverviewData } from "../api";
import { graphHref } from "../evidence/links";
import { count } from "../format";
import type { IngestSummary } from "../Ingest";
import { Empty, Skeleton } from "../ui";
import {
  corpusIntegritySummary,
  HOUR_MS,
  pct,
  sliceOpenRate,
  STATIC_QUALITY_LINKS,
  tokenTotals,
  whenPt,
  type CurvesData,
  type SummaryData,
} from "./opsModel";

type SliceSort = "openDefeaters" | "openRate";

export function OpsQualityPage({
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
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SliceSort>("openDefeaters");
  const [showAll, setShowAll] = useState(false);

  if (overview === undefined && !summary) return <Skeleton />;
  const corpus = corpusIntegritySummary(overview);
  if (!corpus) return <Empty>No synced corpus statistics are available yet.</Empty>;

  const { stats, tip, conflictRate, openDefeaterRate, editionMatchesPublished } = corpus;
  const tok = summary ? tokenTotals(summary) : null;
  const now = curves ? Date.parse(curves.generatedAt) : Date.now();
  const latestJobMs = curves?.latestJobAt ? Date.parse(curves.latestJobAt) : null;
  const jobStale = latestJobMs !== null && now - latestJobMs > HOUR_MS / 2;

  const needle = q.trim().toLowerCase();
  const matchingSlices = [...stats.slices]
    .filter(s => (s.openDefeaters ?? 0) > 0 || needle.length > 0)
    .filter(s => !needle || s.id.toLowerCase().includes(needle) || s.title.toLowerCase().includes(needle))
    .sort((a, b) => {
      if (sort === "openRate") {
        const ra = sliceOpenRate(a.openDefeaters, a.defeaters) ?? -1;
        const rb = sliceOpenRate(b.openDefeaters, b.defeaters) ?? -1;
        return rb - ra || (b.openDefeaters ?? 0) - (a.openDefeaters ?? 0);
      }
      return (b.openDefeaters ?? 0) - (a.openDefeaters ?? 0) || b.defeaters - a.defeaters;
    });
  const visibleSlices = showAll || needle ? matchingSlices : matchingSlices.slice(0, 10);

  return (
    <>
      <div className="ops-strip">
        <div className="ops-metric">
          <div className="ops-metric-label">Source conflicts</div>
          <div className="ops-metric-value is-rust">{count(stats.totalConflicts)}</div>
          <div className="ops-metric-note">
            {count(stats.conflictPapers)} papers ({pct(conflictRate, 1)}) ·{" "}
            <a href="/claims?focus=contested">inspect</a>
          </div>
        </div>

        <div className="ops-metric">
          <div className="ops-metric-label">Open defeaters</div>
          <div className="ops-metric-value is-rust">
            {stats.totalOpenDefeaters != null ? count(stats.totalOpenDefeaters) : "—"}
          </div>
          <div className="ops-metric-note">
            {pct(openDefeaterRate, 1)} of {count(stats.totalDefeaters)} total
          </div>
        </div>

        <div className="ops-metric">
          <div className="ops-metric-label">Span verification</div>
          <div className="ops-metric-value is-blue">{tok ? pct(tok.verifyShare, 1) : "—"}</div>
          <div className="ops-metric-note">
            {tok ? `${count(tok.verifiedResults)} of ${count(tok.resultsAdded)} (14d)` : "Loading…"}
          </div>
        </div>

        <div className="ops-metric">
          <div className="ops-metric-label">Edition parity</div>
          <div className={`ops-metric-value${editionMatchesPublished ? " is-blue" : " is-rust"}`}>
            {editionMatchesPublished ? "In sync" : "Behind"}
          </div>
          <div className="ops-metric-note">
            Edition #{stats.editionSeq ?? "?"} vs #{tip.published ?? "?"}
          </div>
        </div>
      </div>

      <div className="ops-health-row" aria-label="Live sync health">
        <span className="ops-health-item">
          <span className={`ops-pill ${editionMatchesPublished ? "is-ok" : "is-regressed"}`}>
            {editionMatchesPublished ? "in sync" : "out of sync"}
          </span>
          <span>
            Catalogue synced {whenPt(stats.syncedAt)} (<code>{stats.commit.slice(0, 7)}</code>)
          </span>
        </span>
        <span className="ops-health-item">
          <span className={`ops-pill ${jobStale ? "is-regressed" : "is-ok"}`}>
            {jobStale ? "stale" : "fresh"}
          </span>
          <span>
            Runner {curves?.latestJobAt ? whenPt(curves.latestJobAt, now) : "unavailable"}
          </span>
        </span>
        {ingestSummary?.ledger.waves[0] && (
          <span className="ops-health-item">
            <span className="ops-pill">wave {ingestSummary.ledger.waves[0].wave}</span>
            <span>{count(ingestSummary.queue.byStatus.verified ?? 0)} verified papers</span>
          </span>
        )}
      </div>

      <section style={{ display: "grid", gap: 12 }}>
        <div className="ops-sec-head" style={{ marginBottom: 0 }}>
          <h2>
            Highest-friction clinical slices ({count(matchingSlices.length)})
          </h2>
          <a href="/claims?focus=contested">Inspect contested claims →</a>
        </div>

        <div className="ops-controls">
          <label className="ops-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={q}
              placeholder="Filter slices by id or title…"
              onChange={e => setQ(e.target.value)}
            />
          </label>
          <div className="ops-pills" role="group" aria-label="Sort slices">
            <button type="button" aria-pressed={sort === "openDefeaters"} onClick={() => setSort("openDefeaters")}>
              Most open defeaters
            </button>
            <button type="button" aria-pressed={sort === "openRate"} onClick={() => setSort("openRate")}>
              Highest open %
            </button>
          </div>
        </div>

        {visibleSlices.length === 0 ? (
          <Empty>No clinical slices match this filter.</Empty>
        ) : (
          <div className="ops-box ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Clinical slice</th>
                  <th className="num">Open</th>
                  <th className="num">Total</th>
                  <th className="num">Open %</th>
                  <th className="num">Claims</th>
                  <th>Graph</th>
                </tr>
              </thead>
              <tbody>
                {visibleSlices.map(s => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.title}</strong>
                      <div>
                        <code>{s.id}</code>
                      </div>
                    </td>
                    <td className="num">
                      <strong style={{ color: (s.openDefeaters ?? 0) > 0 ? "var(--rust)" : undefined }}>
                        {s.openDefeaters != null ? count(s.openDefeaters) : "—"}
                      </strong>
                    </td>
                    <td className="num">{count(s.defeaters)}</td>
                    <td className="num">{pct(sliceOpenRate(s.openDefeaters, s.defeaters), 0)}</td>
                    <td className="num">{count(s.claims)}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <a href={graphHref(s.id)}>Open graph</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!needle && matchingSlices.length > 10 && (
          <div>
            <button type="button" className="ops-action-btn" onClick={() => setShowAll(v => !v)}>
              {showAll ? "Show top 10 slices" : `Show all ${count(matchingSlices.length)} slices with open defeaters`}
            </button>
          </div>
        )}
      </section>

      <details className="ops-disclosure">
        <summary>
          <span>Build-time audit, freshness &amp; feed reports on onco.cc</span>
          <span className="ops-disclosure-hint">/audit/, /freshness/, /status/ &amp; /corrections/</span>
        </summary>
        <div className="ops-disclosure-body">
          <div className="ops-ref-grid">
            {STATIC_QUALITY_LINKS.map(link => (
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
