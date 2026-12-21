import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { OverviewData } from "../api";
import { graphHref } from "../evidence/links";
import { count } from "../format";
import type { IngestSummary } from "../Ingest";
import { Empty, SearchBox, Skeleton } from "../ui";
import {
  corpusIntegritySummary,
  HOUR_MS,
  opsSectionPath,
  pct,
  sliceOpenRate,
  STATIC_QUALITY_LINKS,
  tokenTotals,
  whenPt,
  type CurvesData,
  type SummaryData,
} from "./opsModel";

type SliceSort = "openDefeaters" | "openRate" | "defeaters" | "claims";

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
  const [onlyOpen, setOnlyOpen] = useState(true);

  if (overview === undefined && !summary) return <Skeleton />;
  const corpus = corpusIntegritySummary(overview);
  if (!corpus) return <Empty>No synced corpus statistics are available yet.</Empty>;

  const { stats, tip, conflictRate, openDefeaterRate, editionMatchesPublished } = corpus;
  const tok = summary ? tokenTotals(summary) : null;
  const now = curves ? Date.parse(curves.generatedAt) : Date.now();
  const latestJobMs = curves?.latestJobAt ? Date.parse(curves.latestJobAt) : null;
  const jobStale = latestJobMs !== null && now - latestJobMs > HOUR_MS / 2;
  const regressed = curves?.check.filter(c => c.status === "regressed").length ?? 0;

  const needle = q.trim().toLowerCase();
  const slices = [...stats.slices]
    .filter(s => (!onlyOpen || (s.openDefeaters ?? 0) > 0))
    .filter(s => !needle || s.id.toLowerCase().includes(needle) || s.title.toLowerCase().includes(needle))
    .sort((a, b) => {
      if (sort === "openRate") {
        const ra = sliceOpenRate(a.openDefeaters, a.defeaters) ?? -1;
        const rb = sliceOpenRate(b.openDefeaters, b.defeaters) ?? -1;
        return rb - ra || (b.openDefeaters ?? 0) - (a.openDefeaters ?? 0);
      }
      if (sort === "defeaters") return b.defeaters - a.defeaters;
      if (sort === "claims") return b.claims - a.claims;
      return (b.openDefeaters ?? 0) - (a.openDefeaters ?? 0) || b.defeaters - a.defeaters;
    });

  return (
    <>
      <div className="ops-kpis cols-5">
        <div className="ops-kpi">
          <div className="ops-kpi-label">Source conflicts</div>
          <div className="ops-kpi-value is-amber">{count(stats.totalConflicts)}</div>
          <div className="ops-kpi-note">
            {count(stats.conflictPapers)} papers ({pct(conflictRate, 1)} of results)
          </div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Open defeaters</div>
          <div className="ops-kpi-value is-amber">
            {stats.totalOpenDefeaters != null ? count(stats.totalOpenDefeaters) : "—"}
          </div>
          <div className="ops-kpi-note">
            {pct(openDefeaterRate, 1)} of {count(stats.totalDefeaters)} total
          </div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Span verification rate</div>
          <div className="ops-kpi-value is-accent">{tok ? pct(tok.verifyShare, 1) : "—"}</div>
          <div className="ops-kpi-note">
            {tok ? `${count(tok.verifiedResults)} of ${count(tok.resultsAdded)} (14d)` : "Loading…"}
          </div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Edition parity</div>
          <div className={`ops-kpi-value${editionMatchesPublished ? " is-accent" : " is-amber"}`}>
            {editionMatchesPublished ? "Synced" : "Behind"}
          </div>
          <div className="ops-kpi-note">
            Catalogue #{stats.editionSeq ?? "?"} · Published #{tip.published ?? "?"}
          </div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Hourly ops checks</div>
          <div className={`ops-kpi-value${regressed > 0 ? " is-amber" : " is-accent"}`}>
            {curves ? (regressed > 0 ? `${regressed} regressed` : "All ok") : "—"}
          </div>
          <div className="ops-kpi-note">
            <a href={opsSectionPath("compute")}>Inspect compute curves</a>
          </div>
        </div>
      </div>

      <section className="panel pad">
        <div className="ops-section-head">
          <h2>Live sync &amp; freshness health</h2>
          <span className="meta">Checked directly against hosted Convex tables</span>
        </div>
        <div className="ops-checks">
          <div className="ops-check-row">
            <span>
              <strong>Published edition parity</strong> · Catalogue edition #{stats.editionSeq ?? "unknown"} vs published
              #{tip.published ?? "none"}
            </span>
            <span className={`ops-status ${editionMatchesPublished ? "is-ok" : "is-regressed"}`}>
              {editionMatchesPublished ? "in sync" : "out of sync"}
            </span>
          </div>
          <div className="ops-check-row">
            <span>
              <strong>Catalogue sync</strong> · commit <code>{stats.commit.slice(0, 9)}</code>
            </span>
            <span className="meta">{whenPt(stats.syncedAt)}</span>
          </div>
          <div className="ops-check-row">
            <span>
              <strong>Modal runner telemetry</strong> ·{" "}
              {curves?.latestJobAt ? `latest job ${whenPt(curves.latestJobAt, now)}` : "latest job time unavailable"}
            </span>
            <span className={`ops-status ${jobStale ? "is-regressed" : "is-ok"}`}>
              {jobStale ? "stale (>30m)" : "fresh"}
            </span>
          </div>
          {ingestSummary && (
            <div className="ops-check-row">
              <span>
                <strong>Ingest ledger &amp; queue</strong> ·{" "}
                {ingestSummary.ledger.waves[0]
                  ? `latest wave ${ingestSummary.ledger.waves[0].wave}`
                  : "no recent waves"}{" "}
                · {count(ingestSummary.queue.byStatus.verified ?? 0)} verified papers
              </span>
              <span className="meta">
                Queue synced {whenPt(new Date(ingestSummary.queue.updatedAt).toISOString())}
              </span>
            </div>
          )}
        </div>
      </section>

      <section>
        <div className="ops-section-head">
          <h2>Clinical slice defeater watchlist ({count(slices.length)})</h2>
          <span style={{ display: "inline-flex", gap: 12, fontSize: 13 }}>
            <a href="/claims?focus=contested">Inspect contested claims →</a>
            <a href="/editions">Browse editions →</a>
          </span>
        </div>

        <div className="panel pad" style={{ display: "grid", gap: 12, marginBottom: 14 }}>
          <div className="ops-toolbar">
            <div style={{ flex: "1 1 280px", maxWidth: 440 }}>
              <SearchBox value={q} onChange={setQ} placeholder="Filter slices by id or title…" />
            </div>
            <div className="ops-pills" role="group" aria-label="Sort slices">
              {(
                [
                  ["openDefeaters", "Most open defeaters"],
                  ["openRate", "Highest open %"],
                  ["defeaters", "Total defeaters"],
                  ["claims", "Most claims"],
                ] as const
              ).map(([id, label]) => (
                <button key={id} type="button" aria-pressed={sort === id} onClick={() => setSort(id)}>
                  {label}
                </button>
              ))}
            </div>
            <label style={{ fontSize: 13, color: "var(--muted)" }}>
              <input type="checkbox" checked={onlyOpen} onChange={e => setOnlyOpen(e.target.checked)} />
              Open defeaters only
            </label>
          </div>
        </div>

        {slices.length === 0 ? (
          <Empty>No clinical slices match these filters.</Empty>
        ) : (
          <div className="panel ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Clinical slice</th>
                  <th className="num">Open defeaters</th>
                  <th className="num">Total defeaters</th>
                  <th className="num">Open %</th>
                  <th className="num">Claims</th>
                  <th className="num">Decisions</th>
                  <th>Inspect</th>
                </tr>
              </thead>
              <tbody>
                {slices.map(s => {
                  const rate = sliceOpenRate(s.openDefeaters, s.defeaters);
                  return (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.title}</strong>
                        <div>
                          <code>{s.id}</code>
                        </div>
                      </td>
                      <td className="num">
                        <strong style={{ color: (s.openDefeaters ?? 0) > 0 ? "var(--amber)" : undefined }}>
                          {s.openDefeaters != null ? count(s.openDefeaters) : "—"}
                        </strong>
                      </td>
                      <td className="num">{count(s.defeaters)}</td>
                      <td className="num">{pct(rate, 0)}</td>
                      <td className="num">{count(s.claims)}</td>
                      <td className="num">{count(s.decisions)}</td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <a href={graphHref(s.id)}>Graph</a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <div className="ops-section-head">
          <h2>Build-time audit, freshness &amp; feed reports</h2>
          <span className="meta">Static corpus checks published on onco.cc</span>
        </div>
        <div className="ops-ref-grid">
          {STATIC_QUALITY_LINKS.map(link => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="ops-ref-card"
            >
              <div className="ops-ref-card-head">
                <span>{link.title}</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </div>
              <p>{link.description}</p>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
