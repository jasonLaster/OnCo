import { useState } from "react";
import { useQuery } from "convex/react";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { api, type EntityDetail } from "./api";
import { count, label, text } from "./format";
import { buildHash } from "./router";
import { Empty, FieldList, Raw, SearchBox, Skeleton } from "./ui";
import { Metadata, Totals } from "./Catalog";
import { EvidenceCard } from "./Evidence";
import { TrialSpecSection } from "./evidence/V3Facets";

function Results({ data }: { data: EntityDetail }) {
  const [q, setQ] = useState("");
  const [only, setOnly] = useState(false);
  const [pmid, setPmid] = useState(data.entity.pmid ?? "");
  const selected = useQuery(api.getPaperResults, pmid ? { pmid, onlyConflicts: only, limit: 300 } : "skip");
  const rows = pmid ? selected?.rows : data.paperResults;
  const filtered = rows?.filter(
    r =>
      (!only || r.body?.sourceConflict) &&
      JSON.stringify(r.body).toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <section id="paper-results" tabIndex={-1}>
      <h2>Full-text paper results</h2>
      <div className="panel pad filters">
        <div className="line">
          <SearchBox value={q} onChange={setQ} placeholder="Filter results, populations or source text" />
          {data.entity.kind === "trial" && data.linkedPmids.length > 0 && (
            <select aria-label="Paper" onChange={e => setPmid(e.target.value)} value={pmid}>
              <option value="">Trial preview</option>
              {data.linkedPmids.map(p => (
                <option key={p} value={p}>
                  PMID {p}
                </option>
              ))}
            </select>
          )}
          <label>
            <input type="checkbox" checked={only} onChange={e => setOnly(e.target.checked)} />
            Conflicts only
          </label>
        </div>
        <p className="meta">
          {filtered && filtered.length + " shown · "}
          {pmid
            ? "First 300 rows per paper"
            : "Preview of up to 40 rows from each of four papers. Select a PMID for more."}{" "}
          Includes abstract results where indexed.
        </p>
      </div>
      {!filtered ? (
        <Skeleton />
      ) : filtered.length ? (
        filtered.map(row => <EvidenceCard key={row.key} row={row} />)
      ) : (
        <Empty>No matching results in the loaded rows.</Empty>
      )}
    </section>
  );
}

function Connections({ data }: { data: EntityDetail }) {
  const [q, setQ] = useState("");
  const groups = Object.entries(data.edgesByKind)
    .map(([kind, edges]) => ({
      kind,
      edges: edges.filter(e =>
        [e.toName, e.relation, kind, e.toId].join(" ").toLowerCase().includes(q.trim().toLowerCase()),
      ),
    }))
    .filter(group => group.edges.length);
  return (
    <aside id="connections" tabIndex={-1} className="graph panel pad">
      <h2>Connected graph</h2>
      <p className="meta">
        {count(data.totalEdgesLoaded)} of {count(data.entity.edgeCount)} edges loaded
      </p>
      <SearchBox value={q} onChange={setQ} placeholder="Filter connections" />
      {!groups.length && <p>No connections found.</p>}
      {groups.map(({ kind, edges }) => (
        <details key={kind} open>
          <summary>
            {label(kind)} · {edges.length}
          </summary>
          {edges.map(e => (
            <a
              className="edge"
              key={[e.toId, e.direction, e.relation].join(":")}
              href={buildHash("entity", e.toId)}
              title={e.toTldr}
            >
              <span className="line meta">
                {e.direction === "in" ? <ArrowLeft size={14} /> : <ArrowRight size={14} />}
                {e.direction} · {e.relation}
              </span>
              {e.toName}
            </a>
          ))}
        </details>
      ))}
    </aside>
  );
}

function jump(id: string) {
  const el = document.getElementById(id);
  el?.focus({ preventScroll: true });
  el?.scrollIntoView({ block: "start" });
}

export function EntityPage({ id }: { id: string }) {
  const data = useQuery(api.getEntity, { entityId: id });
  if (data === undefined) return <Skeleton />;
  if (!data)
    return (
      <Empty>
        Entity unavailable. <a href="/catalog">Search the catalog</a>
      </Empty>
    );
  const { entity: e, payload: p } = data;
  const nct = e.nctId || text(p.nct);
  const links = [
    { name: "PubMed", href: e.pmid && "https://pubmed.ncbi.nlm.nih.gov/" + encodeURIComponent(e.pmid) + "/" },
    {
      name: "DOI",
      href: e.doi && "https://doi.org/" + encodeURI(e.doi).replaceAll("#", "%23").replaceAll("?", "%3F"),
    },
    { name: nct, href: /^NCT\d+$/i.test(nct) && "https://clinicaltrials.gov/study/" + nct },
  ];
  const priority =
    e.kind === "trial"
      ? ["phase", "enrolled", "enrolledBasis", "enrolledNote", "enrollment", "arms", "outcomes", "result"]
      : e.kind === "paper"
        ? ["authors", "journal", "findings", "caveats"]
        : ["aliases", "mechanism", "indications", "description"];
  return (
    <>
      <a href={buildHash("catalog", "", { kind: e.kind })}>← {label(e.kind)} catalog</a>
      <section className="panel pad detail">
        <Metadata entity={e} />
        <h1>{e.name}</h1>
        <div className="line">
          <code>{e.entityId}</code>
          {links.map(
            l =>
              l.href && (
                <a key={l.name} href={l.href} target="_blank" rel="noreferrer">
                  {l.name} <ExternalLink size={13} />
                </a>
              ),
          )}
        </div>
        {(p.tldr || e.tldr) && (
          <p className="lede">
            <strong>TL;DR </strong>
            {text(p.tldr) || e.tldr}
          </p>
        )}
        {p.summary && <p className="prose">{text(p.summary)}</p>}
        <div className="spread tools">
          <Totals entity={e} />
          <div className="line">
            {(e.kind === "paper" || e.kind === "trial") && (
              <button className="subtle" onClick={() => jump("paper-results")}>
                Paper results ↓
              </button>
            )}
            <button className="subtle" onClick={() => jump("connections")}>
              Connections ↓
            </button>
          </div>
        </div>
      </section>
      <div className="dashboard entity">
        <div>
          <section className="panel pad">
            <h2>Record details</h2>
            <FieldList fields={p} priority={priority} omit={["id", "kind", "name", "summary", "tldr"]} />
            <Raw value={p} />
          </section>
          {e.kind === "trial" && data.trialSpec && (
            <section className="panel pad">
              <TrialSpecSection trialSpec={data.trialSpec} />
            </section>
          )}
          {(e.kind === "paper" || e.kind === "trial") && <Results data={data} />}
        </div>
        <Connections data={data} />
      </div>
    </>
  );
}
