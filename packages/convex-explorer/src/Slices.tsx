import { useState } from "react";
import { useQuery } from "convex/react";
import { api, type Stats, type Slice } from "./api";
import { count, label } from "./format";
import { buildHash, setParams } from "./router";
import { Empty, Heading, HistoryButton, SearchBox, Skeleton } from "./ui";
import { EvidenceCard } from "./Evidence";

const sections = [
  ["decision-model", "decisions"],
  ["claim", "claims"],
  ["defeater", "defeaters"],
  ["cohort", "cohorts"],
  ["binding", "bindings"],
  ["model-input", "inputs"],
  ["consumer", "consumers"],
] as const;
function Workbench({ slice, requested }: { slice: Slice; requested: string | null }) {
  const [kind, field] =
    sections.find(([k]) => k === requested) ?? sections.find(([, f]) => slice[f] > 0) ?? sections[0];
  const data = useQuery(api.getSlice, { sliceId: slice.id, kind, limit: 150 });
  const rows = data?.sections[kind];
  return (
    <section>
      <div className="panel pad filters">
        <div className="spread">
          <code>{slice.id}</code>
          <div className="line">
            {slice.claims > 0 && (
              <a href={buildHash("claims", "", { sliceId: slice.id })}>Filter claims →</a>
            )}
            <HistoryButton row={{ kind: "slice", key: slice.id }} />
          </div>
        </div>
        <h2>{slice.title}</h2>
        <div className="pills">
          {sections.map(([k, f]) => (
            <button key={k} aria-pressed={kind === k} onClick={() => setParams({ kind: k })}>
              {label(k)} <small>{count(slice[f])}</small>
            </button>
          ))}
        </div>
      </div>
      {!data ? (
        <Skeleton />
      ) : !rows?.length ? (
        <Empty>No {label(kind).toLowerCase()} rows in this slice.</Empty>
      ) : (
        <>
          <p className="meta">
            {rows.length} of {count(slice[field])} shown · Up to 150 rows per kind
          </p>
          {rows.map(r => (
            <EvidenceCard row={r} key={kind + ":" + r.key} />
          ))}
        </>
      )}
    </section>
  );
}

export function Slices({ stats, id, params }: { stats: Stats; id: string; params: URLSearchParams }) {
  const [q, setQ] = useState("");
  const sorted = [...stats.slices].sort((a, b) => b.claims - a.claims || a.id.localeCompare(b.id));
  const current = id ? sorted.find(s => s.id === id) : sorted[0];
  const visible = sorted.filter(s => (s.id + " " + s.title).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <Heading aside={count(stats.totalSlices) + " clinical slices"}>Reasoning slices</Heading>
      <div className="dashboard workbench">
        <aside className="panel pad">
          <SearchBox value={q} onChange={setQ} placeholder="Find a slice" />
          {!visible.length && <p>No matching slices.</p>}
          {visible.map(s => (
            <a
              key={s.id}
              className="slice"
              aria-current={s === current ? "page" : undefined}
              href={buildHash("slices", s.id)}
            >
              {s.title}
              <span className="meta">
                {s.claims} claims · {s.openDefeaters != null ? `${s.openDefeaters} open / ` : ""}{s.defeaters} defeaters
              </span>
            </a>
          ))}
        </aside>
        {current ? (
          <Workbench slice={current} requested={params.get("kind")} />
        ) : (
          <Empty>Slice unavailable.</Empty>
        )}
      </div>
    </>
  );
}
