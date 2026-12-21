import { useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import type { ClaimFacets, OverviewData } from "../api";
import { decisionHref, graphHref } from "../evidence/links";
import { count } from "../format";
import type { IngestSummary } from "../Ingest";
import { buildUrl } from "../router";
import { Empty, Skeleton } from "../ui";
import { corpusIntegritySummary, opsSectionPath, pct, STATIC_COVERAGE_LINKS } from "./opsModel";

type FacetKey = keyof ClaimFacets;
type SliceMode = "without" | "with" | "all";

const FACET_TABS: readonly { key: FacetKey; label: string; param: string }[] = [
  { key: "cancers", label: "Cancers", param: "cancer" },
  { key: "claimKinds", label: "Claim kinds", param: "claimKind" },
  { key: "endpoints", label: "Endpoints", param: "endpoint" },
  { key: "settings", label: "Settings", param: "setting" },
  { key: "targets", label: "Targets", param: "target" },
  { key: "drugs", label: "Drugs", param: "drug" },
  { key: "payloads", label: "Payloads", param: "payload" },
];

export function OpsCoveragePage({
  ingestSummary,
  overview,
}: {
  ingestSummary?: IngestSummary | null;
  overview?: OverviewData;
}) {
  const [facet, setFacet] = useState<FacetKey>("cancers");
  const [showAllFacets, setShowAllFacets] = useState(false);
  const [q, setQ] = useState("");
  const [sliceMode, setSliceMode] = useState<SliceMode>("without");
  const [showAllSlices, setShowAllSlices] = useState(false);

  if (overview === undefined) return <Skeleton />;
  const corpus = corpusIntegritySummary(overview);
  if (!corpus) return <Empty>No synced corpus coverage statistics are available yet.</Empty>;

  const { stats, paperCount, fullTextPct, slicesWithDecisions } = corpus;
  const withoutDecisions = stats.slices.length - slicesWithDecisions;
  const resultsPerFullText = stats.fullTextPapers > 0 ? stats.totalPaperResults / stats.fullTextPapers : null;

  const activeFacetMeta = FACET_TABS.find(f => f.key === facet) ?? FACET_TABS[0]!;
  const allFacetRows = stats.claimFacets?.[facet] ?? [];
  const visibleFacetRows = showAllFacets ? allFacetRows.slice(0, 25) : allFacetRows.slice(0, 8);
  const maxFacetCount = Math.max(1, ...visibleFacetRows.map(r => r.count));

  const needle = q.trim().toLowerCase();
  const effectiveMode: SliceMode = needle ? "all" : withoutDecisions === 0 && sliceMode === "without" ? "all" : sliceMode;
  const matchingSlices = [...stats.slices]
    .filter(s => {
      if (effectiveMode === "with") return s.decisions > 0;
      if (effectiveMode === "without") return s.decisions === 0;
      return true;
    })
    .filter(s => !needle || s.id.toLowerCase().includes(needle) || s.title.toLowerCase().includes(needle))
    .sort((a, b) => b.claims - a.claims);
  const visibleSlices = showAllSlices || needle ? matchingSlices : matchingSlices.slice(0, 10);

  const buckets = ingestSummary
    ? Object.entries(ingestSummary.queue.byBucket)
        .filter(([, n]) => n > 0)
        .sort((a, b) => b[1] - a[1])
    : [];
  const maxBucket = Math.max(1, ...buckets.map(([, n]) => n));

  return (
    <>
      <div className="ops-strip">
        <div className="ops-metric">
          <div className="ops-metric-label">Full-text papers</div>
          <div className="ops-metric-value is-blue">{pct(fullTextPct, 1)}</div>
          <div className="ops-metric-note">
            {count(stats.fullTextPapers)} of {count(paperCount)} papers
          </div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">Slices with decisions</div>
          <div className="ops-metric-value">
            {count(slicesWithDecisions)} / {count(stats.totalSlices)}
          </div>
          <div className="ops-metric-note">{count(stats.totalDecisionModels)} decision models compiled</div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">Paper results</div>
          <div className="ops-metric-value">{count(stats.totalPaperResults)}</div>
          <div className="ops-metric-note">
            {resultsPerFullText !== null ? `${resultsPerFullText.toFixed(1)} avg / full-text paper` : "—"}
          </div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">Structured claims</div>
          <div className="ops-metric-value">{count(stats.totalClaims)}</div>
          <div className="ops-metric-note">
            <a href="/claims">Browse claims →</a>
          </div>
        </div>
      </div>

      {stats.claimFacets && (
        <section className="ops-box pad" style={{ display: "grid", gap: 14 }}>
          <div className="ops-sec-head" style={{ marginBottom: 0 }}>
            <h2>Claim coverage by facet</h2>
            {allFacetRows.length > 8 && (
              <button
                type="button"
                className="text"
                onClick={() => setShowAllFacets(v => !v)}
              >
                {showAllFacets ? "Show top 8" : `Show top ${Math.min(25, allFacetRows.length)}`}
              </button>
            )}
          </div>
          <div className="ops-pills" role="group" aria-label="Claim coverage facet">
            {FACET_TABS.map(tab => (
              <button
                key={tab.key}
                type="button"
                aria-pressed={facet === tab.key}
                onClick={() => {
                  setFacet(tab.key);
                  setShowAllFacets(false);
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {visibleFacetRows.length > 0 ? (
            <div className="ops-bars">
              {visibleFacetRows.map(row => (
                <div key={row.value} className="ops-bar-row">
                  <a
                    className="ops-bar-label"
                    href={buildUrl("claims", "", { [activeFacetMeta.param]: row.value })}
                    title={row.label}
                  >
                    {row.label}
                  </a>
                  <div className="ops-bar-track">
                    <i style={{ width: `${Math.max(3, (100 * row.count) / maxFacetCount)}%` }} />
                  </div>
                  <strong>{count(row.count)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <p className="ops-meta">No facet counts recorded for {activeFacetMeta.label.toLowerCase()}.</p>
          )}
        </section>
      )}

      <section style={{ display: "grid", gap: 12 }}>
        <div className="ops-sec-head" style={{ marginBottom: 0 }}>
          <h2>Clinical slice coverage ({count(matchingSlices.length)})</h2>
          <span className="ops-meta">Sorted by claims · gaps without decision models shown first</span>
        </div>

        <div className="ops-controls">
          <div className="ops-pills" role="group" aria-label="Slice decision coverage filter">
            <button type="button" aria-pressed={effectiveMode === "without"} onClick={() => setSliceMode("without")}>
              Needs decision model ({count(withoutDecisions)})
            </button>
            <button type="button" aria-pressed={effectiveMode === "with"} onClick={() => setSliceMode("with")}>
              With decision model ({count(slicesWithDecisions)})
            </button>
            <button type="button" aria-pressed={effectiveMode === "all"} onClick={() => setSliceMode("all")}>
              All ({count(stats.slices.length)})
            </button>
          </div>
          <label className="ops-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={q}
              placeholder="Search slices…"
              onChange={e => setQ(e.target.value)}
            />
          </label>
        </div>

        {visibleSlices.length === 0 ? (
          <Empty>No clinical slices match this filter.</Empty>
        ) : (
          <div className="ops-box ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Clinical slice</th>
                  <th className="num">Claims</th>
                  <th className="num">Cohorts</th>
                  <th className="num">Bindings</th>
                  <th className="num">Decisions</th>
                  <th>Explore</th>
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
                    <td className="num">{count(s.claims)}</td>
                    <td className="num">{count(s.cohorts)}</td>
                    <td className="num">{count(s.bindings)}</td>
                    <td className="num">
                      {s.decisions > 0 ? (
                        <span className="ops-pill is-ok">{count(s.decisions)}</span>
                      ) : (
                        <span className="meta">0</span>
                      )}
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {s.decisions > 0 && (
                        <>
                          <a href={decisionHref(s.id)}>Decisions</a>
                          {" · "}
                        </>
                      )}
                      <a href={graphHref(s.id)}>Graph</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!needle && matchingSlices.length > 10 && (
          <div>
            <button type="button" className="ops-action-btn" onClick={() => setShowAllSlices(v => !v)}>
              {showAllSlices ? "Show top 10 slices" : `Show all ${count(matchingSlices.length)} slices`}
            </button>
          </div>
        )}
      </section>

      {ingestSummary && buckets.length > 0 && (
        <details className="ops-disclosure">
          <summary>
            <span>Ingestion backlog by source bucket</span>
            <span className="ops-disclosure-hint">{count(ingestSummary.queue.total)} papers tracked</span>
          </summary>
          <div className="ops-disclosure-body">
            <div className="ops-bars">
              {buckets.map(([name, n]) => (
                <div key={name} className="ops-bar-row">
                  <a
                    className="ops-bar-label"
                    href={
                      name === "extracted"
                        ? opsSectionPath("ingest", { status: "extracted" })
                        : opsSectionPath("ingest", { bucket: name })
                    }
                  >
                    {name}
                  </a>
                  <div className="ops-bar-track">
                    <i style={{ width: `${Math.max(3, (100 * n) / maxBucket)}%` }} />
                  </div>
                  <strong>{count(n)}</strong>
                </div>
              ))}
            </div>
          </div>
        </details>
      )}

      <details className="ops-disclosure">
        <summary>
          <span>World-denominator completeness &amp; gap reports on onco.cc</span>
          <span className="ops-disclosure-hint">/completeness/, /gaps/ &amp; /data-sources/</span>
        </summary>
        <div className="ops-disclosure-body">
          <div className="ops-ref-grid">
            {STATIC_COVERAGE_LINKS.map(link => (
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
