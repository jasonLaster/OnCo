import { useQuery } from "convex/react";
import { ArrowUpRight } from "lucide-react";
import { api, type Stats, type Entity, type Sort } from "./api";
import { count, label } from "./format";
import { buildHash, setParams } from "./router";
import { Empty, Heading, SearchBox, Skeleton, Tag } from "./ui";

export function Metadata({ entity: e }: { entity: Entity }) {
  return (
    <div className="line meta">
      <Tag>{label(e.kind)}</Tag>
      {[
        e.year,
        e.phase && "Phase " + e.phase,
        e.status,
        e.journal,
        e.paperType,
        e.pmid && "PMID " + e.pmid,
        e.nctId || (/^NCT\d+$/i.test(e.entityId) && e.entityId.toUpperCase()),
        e.hasFullText && "Full text",
      ]
        .filter(Boolean)
        .map((v, i) => (
          <span key={i}>{v}</span>
        ))}
    </div>
  );
}
export function Totals({ entity: e }: { entity: Entity }) {
  return (
    <div className="line meta">
      <span>
        {count(e.resultCount)} {e.resultCount === 1 ? "result" : "results"}
      </span>
      <span className={e.conflictCount ? "amber" : ""}>
        {count(e.conflictCount)} {e.conflictCount === 1 ? "conflict" : "conflicts"}
      </span>
      <span>
        {count(e.edgeCount)} {e.edgeCount === 1 ? "edge" : "edges"}
      </span>
    </div>
  );
}

export function Catalog({ stats, params }: { stats: Stats; params: URLSearchParams }) {
  const q = params.get("q") ?? "",
    full = params.has("full");
  const selected = params.get("kind") || undefined;
  const kind = selected ?? (q.trim() ? undefined : full ? "paper" : "cancer");
  const sortBy = params.get("sort");
  const sort: Sort =
    sortBy === "results" || sortBy === "conflicts" || sortBy === "name"
      ? sortBy
      : (kind === "paper" || kind === "trial") && !q.trim()
        ? "results"
        : "name";
  const data = useQuery(api.searchEntities, {
    q: q.trim(),
    kind,
    sort,
    hasFullText: full || undefined,
    limit: 100,
  });
  // Convex ranks searches by relevance. Preserve identifier hits at the top
  // unless the reader explicitly sorts the returned matches.
  const items = data?.items.filter(e => !full || e.hasFullText);
  if (data?.mode === "search" && sortBy)
    items?.sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : sort === "results"
          ? b.resultCount - a.resultCount
          : b.conflictCount - a.conflictCount,
    );
  return (
    <>
      <Heading aside={count(stats.totalEntities) + " entities"}>Catalog</Heading>
      <section className="panel pad filters">
        <div className="line">
          <SearchBox
            value={q}
            onChange={q => setParams({ q })}
            placeholder="Keyword, PMID, NCT or entity ID"
          />
          <label>
            <input
              type="checkbox"
              checked={full}
              onChange={e => setParams({ full: e.target.checked ? "1" : undefined })}
            />
            Full-text only
          </label>
          <select
            aria-label="Sort by"
            value={q.trim() && !sortBy ? "" : sort}
            onChange={e => setParams({ sort: e.target.value })}
          >
            {q.trim() && <option value="">Relevance</option>}
            <option value="name">Name</option>
            <option value="results">Most results</option>
            <option value="conflicts">Most conflicts</option>
          </select>
        </div>
        <div className="pills">
          {q.trim() && (
            <button aria-pressed={!selected} onClick={() => setParams({ kind: undefined })}>
              All kinds
            </button>
          )}
          {stats.entityCounts.map(k => (
            <button
              key={k.kind}
              aria-pressed={kind === k.kind}
              onClick={() => setParams({ kind: selected === k.kind ? undefined : k.kind })}
            >
              {label(k.kind)} <small>{count(k.count)}</small>
            </button>
          ))}
        </div>
      </section>
      {!items ? (
        <Skeleton />
      ) : !items.length ? (
        <Empty>
          No matching records.{" "}
          {/^(NCT)\d+$/i.test(q.trim())
            ? "Some registry IDs appear only in trial details. Try the trial name or acronym."
            : "Try another kind or a broader search."}
        </Empty>
      ) : (
        <>
          <p className="meta">
            {items.length} shown · Up to 100 {data?.mode === "search" ? "search matches" : "records per kind"}
            {!selected && !q.trim() ? " · Type to search across all kinds" : ""}
          </p>
          <div className="cards">
            {items.map(e => (
              <a className="panel pad record" key={e.entityId} href={buildHash("entity", e.entityId)}>
                <Metadata entity={e} />
                <h3>
                  {e.name} <ArrowUpRight size={15} />
                </h3>
                <p>{e.tldr}</p>
                <Totals entity={e} />
              </a>
            ))}
          </div>
        </>
      )}
    </>
  );
}
