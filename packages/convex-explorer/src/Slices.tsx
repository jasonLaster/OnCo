import { useState } from "react";
import { useQuery } from "convex/react";
import { api, type Fields, type Stats, type Slice } from "./api";
import { count, label, text } from "./format";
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

function matchesDecision(row: { key: string; body?: Fields | null }, sliceId: string, decisionId: string): boolean {
  if (!decisionId) return false;
  return (
    row.key === decisionId ||
    row.key === `${sliceId}/${decisionId}` ||
    row.key.endsWith(`/${decisionId}`) ||
    text(row.body?.id) === decisionId
  );
}

function Workbench({
  slice,
  requested,
  selectedDecision,
}: {
  slice: Slice;
  requested: string | null;
  selectedDecision: string | null;
}) {
  const effectiveRequested = requested ?? (selectedDecision ? "decision-model" : null);
  const [kind, field] =
    sections.find(([k]) => k === effectiveRequested) ?? sections.find(([, f]) => slice[f] > 0) ?? sections[0];
  const data = useQuery(api.getSlice, { sliceId: slice.id, kind, limit: 150 });
  const rawRows = data?.sections[kind];
  const decisionTarget = kind === "decision-model" && selectedDecision ? selectedDecision.trim() : "";
  const matchedDecision = decisionTarget && rawRows ? rawRows.find(r => matchesDecision(r, slice.id, decisionTarget)) : undefined;
  const rows =
    rawRows && matchedDecision
      ? [matchedDecision, ...rawRows.filter(r => r !== matchedDecision)]
      : rawRows;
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
            <button
              key={k}
              aria-pressed={kind === k}
              onClick={() => setParams({ kind: k, decision: k === "decision-model" ? selectedDecision || undefined : undefined })}
            >
              {label(k)} <small>{count(slice[f])}</small>
            </button>
          ))}
        </div>
      </div>
      {decisionTarget && data && (
        <div className="panel pad focus-banner">
          <span>
            {matchedDecision ? (
              <>
                Focused on decision model <code>{decisionTarget}</code>
              </>
            ) : (
              <>
                Decision model <code>{decisionTarget}</code> was not found in the loaded slice rows.
              </>
            )}
          </span>
          <button type="button" className="subtle" onClick={() => setParams({ decision: undefined })}>
            Clear focus
          </button>
        </div>
      )}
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
            <EvidenceCard
              row={r}
              key={kind + ":" + r.key}
              focused={Boolean(matchedDecision && r.key === matchedDecision.key)}
            />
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
          <Workbench slice={current} requested={params.get("kind")} selectedDecision={params.get("decision")} />
        ) : (
          <Empty>Slice unavailable.</Empty>
        )}
      </div>
    </>
  );
}
