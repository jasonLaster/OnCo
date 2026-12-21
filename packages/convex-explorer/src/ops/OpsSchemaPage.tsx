import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { OverviewData } from "../api";
import { entitiesHref } from "../evidence/links";
import { count, label } from "../format";
import { Empty, SearchBox, Skeleton } from "../ui";
import {
  corpusIntegritySummary,
  ENTITY_SCHEMA_DESC,
  EVIDENCE_SCHEMA_DESC,
  pct,
  STATIC_SCHEMA_LINKS,
  whenPt,
} from "./opsModel";

function evidenceExplorerHref(kind: string): { href: string; label: string } {
  if (kind === "claim") return { href: "/claims", label: "Claims" };
  if (kind === "decision-model") return { href: "/decisions", label: "Decisions" };
  if (kind === "slice" || kind === "binding" || kind === "cohort" || kind === "model-input" || kind === "consumer")
    return { href: "/graph", label: "Graph" };
  if (kind === "defeater") return { href: "/claims?focus=contested", label: "Contested claims" };
  if (kind === "paper-result") return { href: "/claims", label: "Claims" };
  return { href: "/editions", label: "Editions" };
}

export function OpsSchemaPage({ overview }: { overview?: OverviewData }) {
  const [q, setQ] = useState("");
  if (overview === undefined) return <Skeleton />;
  const corpus = corpusIntegritySummary(overview);
  if (!corpus) return <Empty>No synced corpus statistics are available yet.</Empty>;

  const { stats, tip, editionMatchesPublished, avgEdges } = corpus;
  const needle = q.trim().toLowerCase();
  const entities = [...stats.entityCounts]
    .sort((a, b) => b.count - a.count)
    .filter(
      row =>
        !needle ||
        row.kind.toLowerCase().includes(needle) ||
        label(row.kind).toLowerCase().includes(needle) ||
        (ENTITY_SCHEMA_DESC[row.kind] ?? "").toLowerCase().includes(needle),
    );
  const evidence = [...stats.evidenceCounts]
    .sort((a, b) => b.count - a.count)
    .filter(
      row =>
        !needle ||
        row.kind.toLowerCase().includes(needle) ||
        label(row.kind).toLowerCase().includes(needle) ||
        (EVIDENCE_SCHEMA_DESC[row.kind] ?? "").toLowerCase().includes(needle),
    );
  const maxEntity = Math.max(1, ...stats.entityCounts.map(c => c.count));
  const maxEvidence = Math.max(1, ...stats.evidenceCounts.map(c => c.count));

  return (
    <>
      <div className="ops-kpis cols-5">
        <div className="ops-kpi">
          <div className="ops-kpi-label">Entity kinds</div>
          <div className="ops-kpi-value">{count(stats.entityCounts.length)}</div>
          <div className="ops-kpi-note">{count(stats.totalEntities)} catalogue records</div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Evidence kinds</div>
          <div className="ops-kpi-value">{count(stats.evidenceCounts.length)}</div>
          <div className="ops-kpi-note">{count(stats.totalEvidenceRows)} graph rows</div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Graph edges</div>
          <div className="ops-kpi-value">{count(stats.totalEdges)}</div>
          <div className="ops-kpi-note">{avgEdges.toFixed(1)} avg connections / entity</div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Published edition</div>
          <div className="ops-kpi-value is-accent">
            {tip.published != null ? `#${tip.published}` : "none"}
          </div>
          <div className="ops-kpi-note">
            {editionMatchesPublished ? "Catalogue matches published" : `Catalogue at #${stats.editionSeq ?? "unknown"}`}
          </div>
        </div>

        <div className="ops-kpi">
          <div className="ops-kpi-label">Last synced</div>
          <div className="ops-kpi-value" style={{ fontSize: 17 }}>
            {whenPt(stats.syncedAt)}
          </div>
          <div className="ops-kpi-note">
            commit <code>{stats.commit.slice(0, 9)}</code>
          </div>
        </div>
      </div>

      <div className="panel pad" style={{ display: "grid", gap: 10 }}>
        <div className="ops-toolbar">
          <div>
            <strong>Immutable edition digest</strong>
            <span className="meta" style={{ marginLeft: 10 }}>
              Promotion #{tip.seq}
              {tip.inFlight ? ` · In flight ${tip.inFlight}` : ""}
            </span>
          </div>
          <a href="/editions">Inspect all {count(overview.editions.length)} editions →</a>
        </div>
        <div className="ops-checks">
          {stats.editionManifestSha256 && (
            <div className="ops-check-row">
              <span>Manifest SHA-256</span>
              <code>{stats.editionManifestSha256}</code>
            </div>
          )}
          {stats.editionContentSha256 && (
            <div className="ops-check-row">
              <span>Content SHA-256</span>
              <code>{stats.editionContentSha256}</code>
            </div>
          )}
        </div>
      </div>

      <div style={{ maxWidth: 420 }}>
        <SearchBox value={q} onChange={setQ} placeholder="Filter entity or evidence kinds…" />
      </div>

      <section>
        <div className="ops-section-head">
          <h2>Catalogue entity kinds ({count(entities.length)})</h2>
          <span className="meta">Validated against Zod schemas in src/lib/schema.ts</span>
        </div>
        <div className="panel ops-table-wrap">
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
              {entities.map(row => (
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
        <div className="ops-section-head">
          <h2>Evidence &amp; argument-graph kinds ({count(evidence.length)})</h2>
          <span className="meta">Immutable versioned rows stored in Convex editions</span>
        </div>
        <div className="panel ops-table-wrap">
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
              {evidence.map(row => {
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
                          <i className="is-blue" style={{ width: `${Math.max(3, (100 * row.count) / maxEvidence)}%` }} />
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

      <section>
        <div className="ops-section-head">
          <h2>Full Zod data dictionary &amp; JSON Schema</h2>
          <span className="meta">Generated on every build on onco.cc</span>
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
