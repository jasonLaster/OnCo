import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { ClaimFacets, OverviewData } from "../api";
import { decisionHref, graphHref } from "../evidence/links";
import { count } from "../format";
import type { IngestSummary } from "../Ingest";
import { buildUrl } from "../router";
import { Empty, SearchBox, Skeleton } from "../ui";
import { corpusIntegritySummary, opsSectionPath, pct, STATIC_COVERAGE_LINKS } from "./opsModel";

type FacetKey = keyof ClaimFacets;
type DecisionFilter = "all" | "with" | "without" | "consumers";

const FACET_TABS: readonly { key: FacetKey; label: string; param: string }[] = [
  { key: "cancers", label: "Cancers", param: "cancer" },
  { key: "claimKinds", label: "Claim kinds", param: "claimKind" },
  { key: "endpoints", label: "Endpoints", param: "endpoint" },
  { key: "settings", label: "Settings", param: "setting" },
  { key: "stages", label: "Stages", param: "stage" },
  { key: "targets", label: "Targets", param: "target" },
  { key: "drugs", label: "Drugs", param: "drug" },
  { key: "payloads", label: "Payloads", param: "payload" },
  { key: "subtypes", label: "Subtypes", param: "subtype" },
];

export function OpsCoveragePage({
  ingestSummary,
  overview,
}: {
  ingestSummary?: IngestSummary | null;
  overview?: OverviewData;
}) {
  const [facet, setFacet] = useState<FacetKey>("cancers");
  const [q, setQ] = useState("");
  const [decisionFilter, setDecisionFilter] = useState<DecisionFilter>("all");

  if (overview === undefined) return <Skeleton />;
  const corpus = corpusIntegritySummary(overview);
  if (!corpus) return <Empty>No synced corpus coverage statistics are available yet.</Empty>;

  const { stats, paperCount, fullTextPct, slicesWithDecisions } = corpus;
  const resultsPerFullText = stats.fullTextPapers > 0 ? stats.totalPaperResults / stats.fullTextPapers : null;
  const activeFacetMeta = FACET_TABS.find(f => f.key === facet) ?? FACET_TABS[0]!;
  const facetRows = stats.claimFacets?.[facet]?.slice(0, 15) ?? [];
  const maxFacetCount = Math.max(1, ...facetRows.map(r => r.count));

  const needle = q.trim().toLowerCase();
  const slices = [...stats.slices]
    .filter(s => {
      if (decisionFilter === "with") return s.decisions > 0;
      if (decisionFilter === "without") return s.decisions === 0;
      if (decisionFilter === "consumers") return s.consumers > 0;
      return true;
    })
    .filter(s => !needle || s.id.toLowerCase().includes(needle) || s.title.toLowerCase().includes(needle))
    .sort((a, b) => b.claims - a.claims);

  const buckets = ingestSummary
    ? Object.entries(ingestSummary.queue.byBucket)
        .filter(([, n]) => n > 0)
        .sort((a, b) => b[1] - a[1])
    : [];
  const maxBucket = Math.max(1, ...buckets.map(([, n]) => n));

  return (
    <>
      <div className="ops-kpis cols-5">
        <div className="ops-kpi">
          <div className="ops-kpi-label">Full-text papers</div>
          <div className="ops-kpi-value is-accent">{pct(fullTextPct, 1)}</div>
          <div className="ops-kpi-note">
            {count(stats.fullTextPapers)} of {count(paperCount)} paper entities
          </div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Paper results</div>
          <div className="ops-kpi-value">{count(stats.totalPaperResults)}</div>
          <div className="ops-kpi-note">
            {resultsPerFullText !== null ? `${resultsPerFullText.toFixed(1)} avg / full-text paper` : "—"}
          </div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Clinical slices</div>
          <div className="ops-kpi-value">{count(stats.totalSlices)}</div>
          <div className="ops-kpi-note">
            {count(slicesWithDecisions)} with decision models ({pct(slicesWithDecisions / Math.max(1, stats.totalSlices), 0)})
          </div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Decision models</div>
          <div className="ops-kpi-value">{count(stats.totalDecisionModels)}</div>
          <div className="ops-kpi-note">{count(stats.totalCohorts)} cohorts · {count(stats.totalBindings)} bindings</div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Structured claims</div>
          <div className="ops-kpi-value">{count(stats.totalClaims)}</div>
          <div className="ops-kpi-note">
            <a href="/claims">Browse claims index</a>
          </div>
        </div>
      </div>

      {stats.claimFacets && (
        <section className="panel pad">
          <div className="ops-section-head">
            <h2>Claim coverage by facet</h2>
            <span className="meta">Top {facetRows.length} values · click any row to inspect claims</span>
          </div>
          <div className="ops-pills" role="group" aria-label="Claim coverage facet" style={{ marginBottom: 16 }}>
            {FACET_TABS.map(tab => (
              <button
                key={tab.key}
                type="button"
                aria-pressed={facet === tab.key}
                onClick={() => setFacet(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {facetRows.length > 0 ? (
            <div className="ops-bars">
              {facetRows.map(row => (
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
            <p className="meta">No facet counts recorded for {activeFacetMeta.label.toLowerCase()}.</p>
          )}
        </section>
      )}

      {ingestSummary && buckets.length > 0 && (
        <section className="panel pad">
          <div className="ops-section-head">
            <h2>Ingestion backlog coverage</h2>
            <a href={opsSectionPath("ingest")}>Open Ingest Pipeline →</a>
          </div>
          <div className="ops-bars">
            {buckets.map(([name, n]) => (
              <div key={name} className="ops-bar-row">
                <a
                  className="ops-bar-label"
                  href={name === "extracted" ? opsSectionPath("ingest", { status: "extracted" }) : opsSectionPath("ingest", { bucket: name })}
                >
                  {name}
                </a>
                <div className="ops-bar-track">
                  <i className="is-blue" style={{ width: `${Math.max(3, (100 * n) / maxBucket)}%` }} />
                </div>
                <strong>{count(n)}</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="ops-section-head">
          <h2>Clinical slice coverage ({count(slices.length)})</h2>
          <span className="meta">Claims, cohorts, bindings, decision models, inputs, and consumers</span>
        </div>

        <div className="panel pad" style={{ marginBottom: 14 }}>
          <div className="ops-toolbar">
            <div style={{ flex: "1 1 280px", maxWidth: 440 }}>
              <SearchBox value={q} onChange={setQ} placeholder="Search clinical slices…" />
            </div>
            <div className="ops-pills" role="group" aria-label="Slice decision coverage filter">
              {(
                [
                  ["all", `All (${stats.slices.length})`],
                  ["with", `With decision model (${slicesWithDecisions})`],
                  ["without", `No decision model (${stats.slices.length - slicesWithDecisions})`],
                  ["consumers", "With consumers"],
                ] as const
              ).map(([id, text]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={decisionFilter === id}
                  onClick={() => setDecisionFilter(id)}
                >
                  {text}
                </button>
              ))}
            </div>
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
                  <th className="num">Claims</th>
                  <th className="num">Cohorts</th>
                  <th className="num">Bindings</th>
                  <th className="num">Decisions</th>
                  <th className="num">Inputs</th>
                  <th className="num">Consumers</th>
                  <th>Explore</th>
                </tr>
              </thead>
              <tbody>
                {slices.map(s => (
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
                        <span className="ops-status is-ok">{count(s.decisions)}</span>
                      ) : (
                        <span className="meta">0</span>
                      )}
                    </td>
                    <td className="num">{count(s.inputs)}</td>
                    <td className="num">{count(s.consumers)}</td>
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
      </section>

      <section>
        <div className="ops-section-head">
          <h2>World-denominator completeness &amp; gap reports</h2>
          <span className="meta">External benchmark coverage on onco.cc</span>
        </div>
        <div className="ops-ref-grid">
          {STATIC_COVERAGE_LINKS.map(link => (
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
