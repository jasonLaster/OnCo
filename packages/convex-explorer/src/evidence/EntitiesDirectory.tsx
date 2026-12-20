import { useState } from "react";
import { useQuery } from "convex/react";
import { ArrowLeft, ArrowRight, Search, X } from "lucide-react";
import { api, type Entity, type Sort, type Stats } from "../api";
import { count, label } from "../format";
import {
  CORE_ENTITY_KINDS,
  PAPER_TYPE_OPTIONS,
  PAYLOAD_FAMILY_TERMS,
  PHASE_OPTIONS,
  SECONDARY_ENTITY_KINDS,
  STATUS_OPTIONS_BY_KIND,
  kindLabel,
  kindMeta,
  paperTypeDisplay,
  phaseDisplay,
  type EntitiesQueryState,
} from "./entityModel";
import { entitiesHref, entityHref, filterClaimsHref } from "./links";
import { useSsrFallback } from "./ssr";

export const DIRECTORY_PAGE_SIZE = 40;

export function entityDirectoryQueryArgs(activeKind: string, state: EntitiesQueryState) {
  const isPayloads = activeKind === "payloads";
  const hasSearch = Boolean(state.q.trim());
  const effectiveKind = isPayloads ? "payloads" : activeKind || (hasSearch ? "" : "trial");
  const defaultSort: Sort =
    effectiveKind === "paper" || effectiveKind === "trial" ? "results" : "name";
  const activeSort: Sort = state.sort ?? defaultSort;

  if (isPayloads) {
    return {
      isPayloads: true as const,
      effectiveKind,
      activeSort,
      payloadArgs: { entityIds: PAYLOAD_FAMILY_TERMS.map(p => p.termId), kind: "term", limit: 30 },
      listArgs: "skip" as const,
    };
  }
  return {
    isPayloads: false as const,
    effectiveKind,
    activeSort,
    payloadArgs: "skip" as const,
    listArgs: {
      q: state.q.trim() || undefined,
      kind: effectiveKind || undefined,
      hasFullText: state.fullText ? true : undefined,
      onlyConflicts: state.conflicts ? true : undefined,
      phase: effectiveKind === "trial" && state.phase ? state.phase : undefined,
      paperType: effectiveKind === "paper" && state.paperType ? state.paperType : undefined,
      status: state.status || undefined,
      sort: hasSearch && !state.sort ? undefined : activeSort,
      cursor: !hasSearch && state.cursor ? state.cursor : undefined,
      limit: DIRECTORY_PAGE_SIZE,
    },
  };
}

function entityOverline(e: Entity, showKind: boolean): string[] {
  const parts: string[] = [];
  if (showKind) parts.push(kindLabel(e.kind));
  if (e.phase) parts.push(phaseDisplay(e.phase));
  if (e.paperType) parts.push(paperTypeDisplay(e.paperType));
  if (e.status) parts.push(label(e.status));
  if (e.journal) parts.push(e.journal);
  if (e.year) parts.push(String(e.year));
  if (e.nctId) parts.push(e.nctId);
  else if (e.pmid) parts.push(`PMID ${e.pmid}`);
  return parts;
}

export function EntityDirectoryRow({ entity: e, showKind }: { entity: Entity; showKind: boolean }) {
  const overline = entityOverline(e, showKind);
  const hasConflicts = e.conflictCount > 0;
  const hasResults = e.resultCount > 0;

  return (
    <article role="listitem" className="lrow" data-entity={e.entityId}>
      <a href={entityHref(e.entityId, e.kind)} className="lrow-trigger">
        <div className="lrow-main">
          <div className="lrow-overline">
            <span>{overline.join(" · ") || kindLabel(e.kind)}</span>
            {e.hasFullText && <em className="cue-decision">Full text</em>}
            {hasConflicts && (
              <em className="cue-conflict">
                {count(e.conflictCount)} {e.conflictCount === 1 ? "conflict" : "conflicts"}
              </em>
            )}
          </div>
          <h2 className="lrow-statement">{e.name}</h2>
          {e.tldr && (
            <div className="lrow-provenance">
              <span className="lrow-study">{e.tldr}</span>
            </div>
          )}
        </div>

        <div className="lrow-standing">
          {hasResults ? (
            <span className={"status-mark " + (hasConflicts ? "is-contested" : "is-supported")}>
              <i aria-hidden="true" />
              {count(e.resultCount)} {e.resultCount === 1 ? "result" : "results"}
            </span>
          ) : (
            <span className="status-mark is-neutral">
              <i aria-hidden="true" />
              {count(e.edgeCount)} {e.edgeCount === 1 ? "connection" : "connections"}
            </span>
          )}
          <small>
            {hasResults
              ? `${count(e.edgeCount)} ${e.edgeCount === 1 ? "edge" : "edges"}`
              : e.entityId}
          </small>
        </div>

        <ArrowRight className="lrow-arrow" size={16} aria-hidden="true" />
      </a>
    </article>
  );
}

/** Curated ADC Payloads cross-kind lens combining `claimFacets.payloads` + live payload `term` entities. */
export function PayloadsLensView({
  stats,
  payloadTerms,
  loading,
}: {
  stats: Stats | null;
  payloadTerms: Entity[];
  loading: boolean;
}) {
  const [filter, setFilter] = useState("");
  const facetCounts = new Map((stats?.claimFacets?.payloads ?? []).map(p => [p.value, p]));
  const termById = new Map(payloadTerms.map(t => [t.entityId, t]));

  const rows = PAYLOAD_FAMILY_TERMS.map(p => {
    const term = termById.get(p.termId);
    const facet = facetCounts.get(p.familyId);
    return {
      ...p,
      term,
      claimCount: facet?.count ?? 0,
    };
  });

  // Also include any dynamic payload families present in `claimFacets.payloads` beyond our core list.
  const known = new Set(PAYLOAD_FAMILY_TERMS.map(p => p.familyId));
  for (const f of stats?.claimFacets?.payloads ?? []) {
    if (known.has(f.value)) continue;
    rows.push({
      familyId: f.value,
      termId: f.value,
      label: f.label,
      payloadClass: "ADC payload family",
      exampleDrugs: [],
      term: termById.get(f.value),
      claimCount: f.count,
    });
  }

  const q = filter.trim().toLowerCase();
  const visible = q
    ? rows.filter(r =>
        [r.label, r.payloadClass, r.term?.tldr ?? "", r.exampleDrugs.join(" ")].join(" ").toLowerCase().includes(q),
      )
    : rows;

  return (
    <div className="payloads-lens">
      <section className="controls" aria-label="Filter ADC payloads">
        <div className="filters">
          <label className="search-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              aria-label="Filter ADC payloads"
              placeholder="Filter payloads by name, class, or ADC…"
              value={filter}
              onChange={e => setFilter(e.target.value)}
            />
            {filter && (
              <button
                type="button"
                className="icon-clear"
                aria-label="Clear payload filter"
                onClick={() => setFilter("")}
              >
                <X size={14} />
              </button>
            )}
          </label>
        </div>
        <p className="note" style={{ marginTop: 0 }}>
          Payloads link three live Convex sources: normalized claim families, glossary chemistry records (with scoped
          membrane, transporter and DAR observations), and conjugate drug records.
        </p>
      </section>

      {loading && !payloadTerms.length ? (
        <div className="loading" role="status">
          Loading payload profiles…
        </div>
      ) : !visible.length ? (
        <div className="empty" role="status">
          No matching payload families.
        </div>
      ) : (
        <div className="ledger" role="list">
          <div className="lhead" aria-hidden="true">
            <strong>Payload family &amp; chemistry profile</strong>
            <span>Ledger claims</span>
          </div>
          {visible.map(r => (
            <article key={r.familyId} role="listitem" className="lrow">
              <div className="payload-row-body">
                <div className="lrow-main">
                  <div className="lrow-overline">
                    <span>{r.payloadClass}</span>
                    {r.term && <em className="cue-decision">{count(r.term.edgeCount)} linked records</em>}
                  </div>
                  <h2 className="lrow-statement">
                    {r.term ? (
                      <a href={entityHref(r.term.entityId, "term")} className="entity-inline-title">
                        {r.label}
                      </a>
                    ) : (
                      r.label
                    )}
                  </h2>
                  {r.term?.tldr && (
                    <div className="lrow-provenance">
                      <span className="lrow-study">{r.term.tldr}</span>
                    </div>
                  )}
                  <div className="payload-row-links">
                    {r.term && (
                      <a className="u-link" href={entityHref(r.term.entityId, "term")}>
                        Chemistry profile <ArrowRight size={13} />
                      </a>
                    )}
                    {r.exampleDrugs.slice(0, 4).map(drugId => (
                      <a key={drugId} className="entity-mini-pill" href={entityHref(drugId, "drug")}>
                        {label(drugId)}
                      </a>
                    ))}
                  </div>
                </div>

                <div className="lrow-standing">
                  {r.claimCount > 0 ? (
                    <a className="u-link" href={filterClaimsHref({ payload: r.familyId })}>
                      {count(r.claimCount)} {r.claimCount === 1 ? "claim" : "claims"} <ArrowRight size={13} />
                    </a>
                  ) : (
                    <span className="status-mark is-neutral">
                      <i aria-hidden="true" />
                      Reference term
                    </span>
                  )}
                  <small>{r.familyId}</small>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export interface EntitiesDirectoryProps {
  stats: Stats | null;
  activeKind: string;
  state: EntitiesQueryState;
  onNavigate: (dest: string, replace?: boolean) => void;
}

export function EntitiesDirectory({ stats, activeKind, state, onNavigate }: EntitiesDirectoryProps) {
  const [cursorTrail, setCursorTrail] = useState<string[]>([]);
  const countMap = new Map((stats?.entityCounts ?? []).map(c => [c.kind, c.count]));
  const hasSearch = Boolean(state.q.trim());
  const { isPayloads, effectiveKind, activeSort, payloadArgs, listArgs } = entityDirectoryQueryArgs(
    activeKind,
    state,
  );

  const livePayloadData = useQuery(api.searchEntities, payloadArgs);
  const payloadData = useSsrFallback(livePayloadData, "searchEntities", payloadArgs);

  const liveListData = useQuery(api.searchEntities, listArgs);
  const listData = useSsrFallback(liveListData, "searchEntities", listArgs);

  const items = listData?.items ?? [];
  const activeMeta = effectiveKind && !isPayloads ? kindMeta(effectiveKind) : undefined;
  const activeKindTotal = effectiveKind && !isPayloads ? countMap.get(effectiveKind) : stats?.totalEntities;
  const isSecondaryKind = Boolean(
    effectiveKind && !isPayloads && SECONDARY_ENTITY_KINDS.some(k => k.kind === effectiveKind),
  );
  const statusOptions = STATUS_OPTIONS_BY_KIND[effectiveKind] ?? [];

  const updateDirectory = (
    changes: Partial<{
      kind: string;
      q: string;
      sort: string;
      full: string;
      conflicts: string;
      phase: string;
      paperType: string;
      status: string;
      cursor: string;
    }>,
    replace = false,
  ) => {
    const nextKind = changes.kind !== undefined ? changes.kind : activeKind;
    const kindChanged = changes.kind !== undefined && changes.kind !== activeKind;
    if (!("cursor" in changes) || !changes.cursor) setCursorTrail([]);

    const dest = entitiesHref(nextKind, {
      q: "q" in changes ? changes.q : state.q || undefined,
      sort: "sort" in changes ? changes.sort : kindChanged ? undefined : state.sort,
      full: "full" in changes ? changes.full : kindChanged ? undefined : state.fullText ? "1" : undefined,
      conflicts:
        "conflicts" in changes ? changes.conflicts : kindChanged ? undefined : state.conflicts ? "1" : undefined,
      phase: "phase" in changes ? changes.phase : kindChanged ? undefined : state.phase || undefined,
      paperType: "paperType" in changes ? changes.paperType : kindChanged ? undefined : state.paperType || undefined,
      status: "status" in changes ? changes.status : kindChanged ? undefined : state.status || undefined,
      cursor: "cursor" in changes ? changes.cursor : undefined,
    });
    onNavigate(dest, replace);
  };

  const hasFilters = Boolean(
    state.q.trim() || state.fullText || state.conflicts || state.phase || state.paperType || state.status,
  );

  const pageNumber = state.cursor ? cursorTrail.length + 1 : 1;

  return (
    <div className="shell">
      <section className="intro">
        <div className="kicker">
          Entity directory
          {stats && (
            <>
              <span>/</span>
              {count(stats.totalEntities)} structured records
            </>
          )}
        </div>
        <h1>
          {isPayloads
            ? "ADC payloads and chemistry"
            : activeMeta
              ? activeMeta.plural
              : "Trials, papers, treatments & targets"}
        </h1>
        <p>
          {isPayloads
            ? "Explore antibody-drug conjugate payload families across live ledger claims, chemical observations, and linked drugs."
            : activeMeta?.blurb ??
              "Browse the oncology catalogue by kind or search by name, PMID, NCT, or entity ID. Every record links directly to extracted results and ledger claims."}
        </p>
      </section>

      <div className="entity-kind-bar" role="navigation" aria-label="Entity kinds">
        <div className="switch">
          {CORE_ENTITY_KINDS.map(k => {
            const active = effectiveKind === k.kind;
            const n = countMap.get(k.kind);
            return (
              <a
                key={k.kind}
                href={entitiesHref(k.kind)}
                className="switch-link"
                aria-current={active ? "page" : undefined}
              >
                {k.plural}
                {n != null && <small>{count(n)}</small>}
              </a>
            );
          })}
          <a
            href={entitiesHref("payloads")}
            className="switch-link"
            aria-current={isPayloads ? "page" : undefined}
          >
            Payloads
          </a>
        </div>

        <label className="more-kinds-wrap">
          <span className="sr-only">More entity kinds</span>
          <select
            aria-label="More entity kinds"
            className={"more-kinds-select" + (isSecondaryKind ? " is-active" : "")}
            value={isSecondaryKind ? effectiveKind : ""}
            onChange={e => {
              const val = e.target.value;
              if (val) updateDirectory({ kind: val, cursor: undefined });
            }}
          >
            <option value="">More kinds ({SECONDARY_ENTITY_KINDS.length})…</option>
            {SECONDARY_ENTITY_KINDS.map(k => {
              const n = countMap.get(k.kind);
              return (
                <option key={k.kind} value={k.kind}>
                  {k.plural}
                  {n != null ? ` (${count(n)})` : ""}
                </option>
              );
            })}
          </select>
        </label>
      </div>

      {isPayloads ? (
        <PayloadsLensView
          stats={stats}
          payloadTerms={payloadData?.items ?? []}
          loading={payloadData === undefined}
        />
      ) : (
        <>
          <section className="controls" aria-label="Filter entities">
            <div className="filters">
              <label className="search-wrap">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Search entities by keyword, PMID, NCT, or entity ID"
                  placeholder="Search keyword, PMID, NCT, or entity ID…"
                  value={state.q}
                  onChange={e => updateDirectory({ q: e.target.value || undefined, cursor: undefined }, true)}
                />
                {state.q && (
                  <button
                    type="button"
                    className="icon-clear"
                    aria-label="Clear search"
                    onClick={() => updateDirectory({ q: undefined, cursor: undefined }, true)}
                  >
                    <X size={14} />
                  </button>
                )}
              </label>

              {effectiveKind === "trial" && (
                <select
                  aria-label="Filter by trial phase"
                  value={state.phase}
                  onChange={e => updateDirectory({ phase: e.target.value || undefined, cursor: undefined })}
                >
                  <option value="">All phases</option>
                  {PHASE_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              )}

              {effectiveKind === "paper" && (
                <select
                  aria-label="Filter by paper type"
                  value={state.paperType}
                  onChange={e => updateDirectory({ paperType: e.target.value || undefined, cursor: undefined })}
                >
                  <option value="">All study types</option>
                  {PAPER_TYPE_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              )}

              {statusOptions.length > 0 && (
                <select
                  aria-label="Filter by status"
                  value={state.status}
                  onChange={e => updateDirectory({ status: e.target.value || undefined, cursor: undefined })}
                >
                  <option value="">All statuses</option>
                  {statusOptions.map(o => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              )}

              <select
                aria-label="Sort entities"
                value={hasSearch && !state.sort ? "" : activeSort}
                onChange={e => updateDirectory({ sort: e.target.value || undefined, cursor: undefined })}
              >
                {hasSearch && <option value="">Sort · Relevance</option>}
                <option value="results">Sort · Most results</option>
                <option value="conflicts">Sort · Most conflicts</option>
                {effectiveKind === "paper" && <option value="year">Sort · Newest year</option>}
                <option value="name">Sort · Name A–Z</option>
              </select>
            </div>

            <div className="tools">
              <div className="entity-toggles">
                {(effectiveKind === "paper" || effectiveKind === "trial" || !effectiveKind) && (
                  <>
                    <label className="toggle-pill">
                      <input
                        type="checkbox"
                        checked={state.fullText}
                        onChange={e =>
                          updateDirectory({ full: e.target.checked ? "1" : undefined, cursor: undefined })
                        }
                      />
                      Full-text results
                    </label>
                    <label className="toggle-pill">
                      <input
                        type="checkbox"
                        checked={state.conflicts}
                        onChange={e =>
                          updateDirectory({ conflicts: e.target.checked ? "1" : undefined, cursor: undefined })
                        }
                      />
                      Conflicts only
                    </label>
                  </>
                )}
                {hasSearch && effectiveKind && (
                  <button
                    type="button"
                    className="text-action"
                    onClick={() => updateDirectory({ kind: "", cursor: undefined })}
                  >
                    Search across all 21 kinds
                  </button>
                )}
              </div>

              <div className="tools-right">
                {hasFilters && (
                  <button
                    type="button"
                    className="text-action"
                    onClick={() =>
                      updateDirectory({
                        q: undefined,
                        full: undefined,
                        conflicts: undefined,
                        phase: undefined,
                        paperType: undefined,
                        status: undefined,
                        cursor: undefined,
                      })
                    }
                  >
                    Clear
                  </button>
                )}
                <span className="count-readout">
                  {listData === undefined
                    ? "Reading catalogue…"
                    : hasSearch
                      ? `${count(items.length)} search ${items.length === 1 ? "match" : "matches"}`
                      : `${count(items.length)} shown${
                          activeKindTotal != null && !hasFilters ? ` of ${count(activeKindTotal)}` : ""
                        }`}
                </span>
              </div>
            </div>
          </section>

          {listData === undefined ? (
            <div className="loading" role="status">
              Reading {effectiveKind ? kindLabel(effectiveKind, true).toLowerCase() : "entities"}…
            </div>
          ) : !items.length ? (
            <div className="empty" role="status">
              <p>
                No matching records.{" "}
                {/^NCT\d+$/i.test(state.q.trim())
                  ? "Some registry IDs appear only inside trial details — try searching by trial name or acronym."
                  : "Try clearing a filter or broadening your search."}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  className="text-action"
                  onClick={() =>
                    updateDirectory({
                      q: undefined,
                      full: undefined,
                      conflicts: undefined,
                      phase: undefined,
                      paperType: undefined,
                      status: undefined,
                      cursor: undefined,
                    })
                  }
                >
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="ledger" role="list">
                <div className="lhead" aria-hidden="true">
                  <strong>Record &amp; plain-English summary</strong>
                  <span>Evidence coverage</span>
                </div>
                {items.map(e => (
                  <EntityDirectoryRow key={e.entityId} entity={e} showKind={!effectiveKind} />
                ))}
              </div>

              {listData.mode === "browse" && (Boolean(state.cursor) || !listData.isDone) && (
                <nav className="pager" aria-label="Entity pages">
                  <button
                    type="button"
                    disabled={!state.cursor}
                    onClick={() => {
                      const prevTrail = cursorTrail.slice(0, -1);
                      const prevCursor = prevTrail[prevTrail.length - 1];
                      setCursorTrail(prevTrail);
                      updateDirectory({ cursor: prevCursor || undefined });
                      window.scrollTo?.({ top: 0, behavior: "smooth" });
                    }}
                  >
                    <ArrowLeft size={15} /> Previous
                  </button>
                  <span>Page {pageNumber}</span>
                  <button
                    type="button"
                    disabled={Boolean(listData.isDone) || !listData.continueCursor}
                    onClick={() => {
                      if (!listData.continueCursor) return;
                      setCursorTrail(t => [...t, state.cursor]);
                      updateDirectory({ cursor: listData.continueCursor });
                      window.scrollTo?.({ top: 0, behavior: "smooth" });
                    }}
                  >
                    Next <ArrowRight size={15} />
                  </button>
                </nav>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
