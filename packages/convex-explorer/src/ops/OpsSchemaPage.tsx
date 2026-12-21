import { useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import type { OverviewData } from "../api";
import { entitiesHref } from "../evidence/links";
import { count, label } from "../format";
import { Empty, Skeleton } from "../ui";
import {
  corpusIntegritySummary,
  ENTITY_SCHEMA_DESC,
  EVIDENCE_SCHEMA_DESC,
  pct,
  STATIC_SCHEMA_LINKS,
  whenPt,
} from "./opsModel";

function evidenceExplorerHref(kind: string): { href: string; label: string } {
  if (kind === "claim" || kind === "paper-result") return { href: "/claims", label: "Claims" };
  if (kind === "decision-model") return { href: "/decisions", label: "Decisions" };
  if (kind === "slice" || kind === "binding" || kind === "cohort" || kind === "model-input" || kind === "consumer")
    return { href: "/graph", label: "Graph" };
  if (kind === "defeater") return { href: "/claims?focus=contested", label: "Contested" };
  return { href: "/editions", label: "Editions" };
}

export function OpsSchemaPage({ overview }: { overview?: OverviewData }) {
  const [q, setQ] = useState("");
  const [showAllEntities, setShowAllEntities] = useState(false);
  const [showAllEvidence, setShowAllEvidence] = useState(false);

  if (overview === undefined) return <Skeleton />;
  const corpus = corpusIntegritySummary(overview);
  if (!corpus) return <Empty>No synced corpus statistics are available yet.</Empty>;

  const { stats, tip, editionMatchesPublished, avgEdges } = corpus;
  const needle = q.trim().toLowerCase();

  const allEntities = [...stats.entityCounts]
    .sort((a, b) => b.count - a.count)
    .filter(
      row =>
        !needle ||
        row.kind.toLowerCase().includes(needle) ||
        label(row.kind).toLowerCase().includes(needle) ||
        (ENTITY_SCHEMA_DESC[row.kind] ?? "").toLowerCase().includes(needle),
    );
  const visibleEntities = showAllEntities || needle ? allEntities : allEntities.slice(0, 8);

  const allEvidence = [...stats.evidenceCounts]
    .sort((a, b) => b.count - a.count)
    .filter(
      row =>
        !needle ||
        row.kind.toLowerCase().includes(needle) ||
        label(row.kind).toLowerCase().includes(needle) ||
        (EVIDENCE_SCHEMA_DESC[row.kind] ?? "").toLowerCase().includes(needle),
    );
  const visibleEvidence = showAllEvidence || needle ? allEvidence : allEvidence.slice(0, 5);

  const maxEntity = Math.max(1, ...stats.entityCounts.map(c => c.count));
  const maxEvidence = Math.max(1, ...stats.evidenceCounts.map(c => c.count));

  return (
    <>
      <div className="ops-strip">
        <div className="ops-metric">
          <div className="ops-metric-label">Entity kinds</div>
          <div className="ops-metric-value">{count(stats.entityCounts.length)}</div>
          <div className="ops-metric-note">{count(stats.totalEntities)} catalogue records</div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">Evidence kinds</div>
          <div className="ops-metric-value">{count(stats.evidenceCounts.length)}</div>
          <div className="ops-metric-note">{count(stats.totalEvidenceRows)} graph rows</div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">Graph edges</div>
          <div className="ops-metric-value">{count(stats.totalEdges)}</div>
          <div className="ops-metric-note">{avgEdges.toFixed(1)} avg / entity</div>
        </div>
        <div className="ops-metric">
          <div className="ops-metric-label">Published edition</div>
          <div className={`ops-metric-value${editionMatchesPublished ? " is-blue" : " is-rust"}`}>
            {tip.published != null ? `#${tip.published}` : "none"}
          </div>
          <div className="ops-metric-note">
            synced {whenPt(stats.syncedAt)} · <code>{stats.commit.slice(0, 7)}</code>
          </div>
        </div>
      </div>

      <label className="ops-search">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          value={q}
          placeholder="Filter entity or evidence kinds…"
          onChange={e => setQ(e.target.value)}
        />
      </label>

      <section>
        <div className="ops-sec-head">
          <h2>Catalogue entity kinds ({count(allEntities.length)})</h2>
          {!needle && allEntities.length > 8 && (
            <button
              type="button"
              className="ops-action-btn"
              onClick={() => setShowAllEntities(v => !v)}
            >
              {showAllEntities ? "Show top 8" : `Show all ${count(allEntities.length)} kinds`}
            </button>
          )}
        </div>
        <div className="ops-box ops-table-wrap">
          <table className="ops-table">
            <thead>
              <tr>
                <th>Kind</th>
                <th className="num">Records</th>
                <th>Share</th>
                <th>Role in schema</th>
                <th>Browse</th>
              </tr>
            </thead>
            <tbody>
              {visibleEntities.map(row => (
                <tr key={row.kind}>
                  <td>
                    <strong>{label(row.kind)}</strong>{" "}
                    <code style={{ marginLeft: 4 }}>{row.kind}</code>
                  </td>
                  <td className="num">{count(row.count)}</td>
                  <td>
                    <span className="ops-meter">
                      <span className="meta">{pct(row.count / Math.max(1, stats.totalEntities), 1)}</span>
                      <span className="ops-meter-rail" aria-hidden="true">
                        <i style={{ width: `${Math.max(3, (100 * row.count) / maxEntity)}%` }} />
                      </span>
                    </span>
                  </td>
                  <td className="meta">{ENTITY_SCHEMA_DESC[row.kind] ?? "Typed catalogue record."}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <a href={entitiesHref(row.kind)}>Entities</a>
                    {" · "}
                    <a href={`https://onco.cc/schema/#${row.kind}`} target="_blank" rel="noopener noreferrer">
                      Zod ↗
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <div className="ops-sec-head">
          <h2>Evidence &amp; argument-graph kinds ({count(allEvidence.length)})</h2>
          {!needle && allEvidence.length > 5 && (
            <button
              type="button"
              className="ops-action-btn"
              onClick={() => setShowAllEvidence(v => !v)}
            >
              {showAllEvidence ? "Show top 5" : `Show all ${count(allEvidence.length)} kinds`}
            </button>
          )}
        </div>
        <div className="ops-box ops-table-wrap">
          <table className="ops-table">
            <thead>
              <tr>
                <th>Kind</th>
                <th className="num">Rows</th>
                <th>Share</th>
                <th>Role in argument graph</th>
                <th>Inspect</th>
              </tr>
            </thead>
            <tbody>
              {visibleEvidence.map(row => {
                const link = evidenceExplorerHref(row.kind);
                return (
                  <tr key={row.kind}>
                    <td>
                      <strong>{label(row.kind)}</strong>{" "}
                      <code style={{ marginLeft: 4 }}>{row.kind}</code>
                    </td>
                    <td className="num">{count(row.count)}</td>
                    <td>
                      <span className="ops-meter">
                        <span className="meta">{pct(row.count / Math.max(1, stats.totalEvidenceRows), 1)}</span>
                        <span className="ops-meter-rail" aria-hidden="true">
                          <i style={{ width: `${Math.max(3, (100 * row.count) / maxEvidence)}%` }} />
                        </span>
                      </span>
                    </td>
                    <td className="meta">{EVIDENCE_SCHEMA_DESC[row.kind] ?? "Argument-graph record."}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <a href={link.href}>{link.label}</a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <details className="ops-disclosure">
        <summary>
          <span>Edition SHA-256 digests &amp; Zod data dictionary</span>
          <span className="ops-disclosure-hint">
            Edition #{tip.published ?? "?"} · {count(overview.editions.length)} immutable editions · onco.cc/schema/
          </span>
        </summary>
        <div className="ops-disclosure-body" style={{ display: "grid", gap: 16 }}>
          <div style={{ display: "grid", gap: 6, fontSize: 13 }}>
            <div>
              <strong>Promotion #{tip.seq}</strong>
              {tip.inFlight ? ` · In flight ${tip.inFlight}` : ""} ·{" "}
              <a href="/editions">Open editions audit trail →</a>
            </div>
            {stats.editionManifestSha256 && (
              <div>
                <span className="ops-meta">Manifest SHA-256: </span>
                <code>{stats.editionManifestSha256}</code>
              </div>
            )}
            {stats.editionContentSha256 && (
              <div>
                <span className="ops-meta">Content SHA-256: </span>
                <code>{stats.editionContentSha256}</code>
              </div>
            )}
          </div>
          <div className="ops-ref-grid">
            {STATIC_SCHEMA_LINKS.map(link => (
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
