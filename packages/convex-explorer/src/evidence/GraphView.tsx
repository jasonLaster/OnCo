import { useQuery } from "convex/react";
import { ArrowRight } from "lucide-react";
import { api, type ClaimRow, type Row, type Slice, type Stats } from "../api";
import { defeaterKind, defeaterStatus, isDesignDefeater } from "../claimView";
import { count, formatPaperResultEstimate, label } from "../format";
import {
  extractDecisionCitations,
  extractIndirectDecisionCitations,
  findDownstreamClaims,
  type DecisionCitation,
  type IndirectDecisionCitation,
} from "../sliceGraph";
import {
  DecisionCard,
  DecisionCitationCard,
  UnifiedBindingCard,
  UnifiedClaimCard,
  UnifiedCohortCard,
  UnifiedDefeaterCard,
} from "./Cards";
import { claimHref, decisionHref, entityHref, filterClaimsHref, graphHref } from "./links";
import { useSsrFallback } from "./ssr";
import { claimStanding } from "./model";

export type GraphSection = "graph" | "decision-model" | "claim" | "defeater" | "cohort" | "binding";

export const GRAPH_SECTIONS: readonly { id: GraphSection; label: string; countKey?: keyof Slice }[] = [
  { id: "graph", label: "Argument graph" },
  { id: "decision-model", label: "Decisions", countKey: "decisions" },
  { id: "claim", label: "Claims", countKey: "claims" },
  { id: "defeater", label: "Defeaters", countKey: "defeaters" },
  { id: "cohort", label: "Cohorts", countKey: "cohorts" },
  { id: "binding", label: "Bindings", countKey: "bindings" },
];

export function ArgumentFlow({
  slice,
  claim,
  loading,
  downstreamClaims,
  directDecisions,
  indirectDecisions,
  decisionsLoading,
}: {
  slice: Slice;
  claim: ClaimRow | null;
  loading: boolean;
  downstreamClaims: ClaimRow[];
  directDecisions: DecisionCitation[];
  indirectDecisions: IndirectDecisionCitation[];
  decisionsLoading: boolean;
}) {
  if (loading) {
    return (
      <div className="loading" role="status">
        Loading claim neighbourhood…
      </div>
    );
  }
  if (!claim) {
    return <div className="empty">Select a claim in this slice to trace its upstream evidence and downstream decisions.</div>;
  }

  const standing = claimStanding(claim);
  const searches = Array.isArray(claim.body?.searches) ? claim.body.searches : [];
  const directIds = new Set(directDecisions.map(d => d.decisionId));
  const fallbackDecisions = (claim.decisions ?? []).filter(d => !directIds.has(d.id));
  const indirectByClaim = new Map(indirectDecisions.map(item => [item.viaClaimId, item]));
  const openDefs = claim.defeaters.filter(d => d.status === "open" && !isDesignDefeater(d));

  return (
    <div className="graph-flow" aria-label={`Argument graph for ${claim.claimId}`}>
      {/* Column 1: Upstream Evidence & Premises */}
      <section className="graph-col" aria-label="Upstream evidence and premises">
        <div className="graph-col-head">
          <span className="kicker">01 / Upstream</span>
          <strong>Evidence &amp; premises</strong>
        </div>

        <div className="u-stack">
          {claim.evidenceItems.map(ev => {
            const est = ev.body ? formatPaperResultEstimate(ev.body) : "";
            return (
              <article key={ev.key || ev.resultId} className="u-card">
                <div className="u-card-top">
                  <span className="u-card-kind">Paper result</span>
                  {ev.paperId ? (
                    <a className="u-link" href={entityHref(ev.paperId, "paper")}>
                      {ev.pmid ? `PMID ${ev.pmid}` : "Paper"} <ArrowRight size={13} />
                    </a>
                  ) : (
                    ev.pmid && <span className="u-card-meta">PMID {ev.pmid}</span>
                  )}
                </div>
                <h4 className="u-card-title">
                  {ev.paperTitle || ev.resultId}
                  {ev.paperYear ? ` (${ev.paperYear})` : ""}
                </h4>
                {est && <div className="u-card-figure">{est}</div>}
                <div className="u-card-foot">
                  <code>{ev.resultId || ev.key}</code>
                  {ev.hasConflict && (
                    <span className="status-mark is-contested">
                      <i aria-hidden="true" />
                      Conflict
                    </span>
                  )}
                </div>
              </article>
            );
          })}

          {claim.premises.map(p => (
            <article key={p.id} className="u-card">
              <div className="u-card-top">
                <span className="u-card-kind">Premise · {label(p.kind)}</span>
                <a className="u-link" href={graphHref(p.sliceId, p.id)}>
                  Focus <ArrowRight size={13} />
                </a>
              </div>
              <p className="u-card-stmt">{p.statement}</p>
              <div className="u-card-foot">
                <code>{p.id}</code>
                {p.openDefeatersCount > 0 && (
                  <span className="status-mark is-contested">
                    <i aria-hidden="true" />
                    {p.openDefeatersCount} open
                  </span>
                )}
              </div>
            </article>
          ))}

          {claim.evidenceItems.length === 0 && claim.premises.length === 0 && (
            <div className="graph-empty">
              {searches.length > 0
                ? `Backed by ${searches.length} logged registry ${searches.length === 1 ? "search" : "searches"} (no direct paper result).`
                : "No linked paper results or premise claims recorded."}
            </div>
          )}
        </div>
      </section>

      {/* Column 2: Focused Claim */}
      <section className="graph-col is-center" aria-label="Focused claim">
        <div className="graph-col-head">
          <span className="kicker">02 / Claim</span>
          <strong>{label(claim.claimKind)} claim</strong>
        </div>

        <article className="u-card is-focused">
          <div className="u-card-top">
            <span className={"status-mark is-" + standing.tone}>
              <i aria-hidden="true" />
              {standing.label}
            </span>
            <code>{claim.claimId}</code>
          </div>

          <h3 className="graph-focus-stmt">{claim.statement}</h3>

          <div className="graph-focus-meta">
            {claim.cancer && <span>{label(claim.cancer)}</span>}
            {claim.endpoint && <span>{label(claim.endpoint)}</span>}
            {claim.assumptions && claim.assumptions.length > 0 && (
              <span>
                {claim.assumptions.length} typed {claim.assumptions.length === 1 ? "assumption" : "assumptions"}
              </span>
            )}
          </div>

          {openDefs.length > 0 && (
            <div className="graph-defeaters">
              <div className="section-label is-rust">Open objections ({openDefs.length})</div>
              {openDefs.slice(0, 3).map(d => (
                <div key={d.id} className="defeater-item">
                  <div className="defeater-head">
                    {defeaterStatus(d.status)} · {defeaterKind(d.kind)}
                  </div>
                  <p>{d.statement}</p>
                </div>
              ))}
            </div>
          )}

          <div className="graph-focus-actions">
            <a className="article-cta" href={claimHref({ claimKey: claim.key })}>
              Open full claim dossier <ArrowRight size={14} />
            </a>
          </div>
        </article>
      </section>

      {/* Column 3: Downstream Decisions & Dependent Claims */}
      <section className="graph-col" aria-label="Downstream decisions and dependent claims">
        <div className="graph-col-head">
          <span className="kicker">03 / Downstream</span>
          <strong>Decisions &amp; dependent claims</strong>
        </div>

        <div className="u-stack">
          {decisionsLoading && directDecisions.length === 0 ? (
            <div className="graph-empty">Checking decision models in {slice.id}…</div>
          ) : (
            <>
              {directDecisions.map(cit => (
                <DecisionCitationCard
                  key={cit.decisionKey}
                  citation={cit}
                  sliceId={slice.id}
                  claimId={claim.claimId}
                />
              ))}
              {fallbackDecisions.map(dec => (
                <article key={dec.sliceId + "/" + dec.id} className="u-card is-decision">
                  <div className="u-card-top">
                    <span className="u-card-kind">Decision model</span>
                    <a className="u-link" href={decisionHref(dec.sliceId, dec.id, claim.claimId)}>
                      Open decision <ArrowRight size={13} />
                    </a>
                  </div>
                  <h4 className="u-card-title">{dec.title}</h4>
                  <div className="u-card-foot">
                    <code>{dec.id}</code>
                  </div>
                </article>
              ))}
            </>
          )}

          {downstreamClaims.map(dep => {
            const indirect = indirectByClaim.get(dep.claimId);
            return (
              <div key={dep.key} className="u-stack-tight">
                <UnifiedClaimCard claim={dep} roleTag={`Synthesis · ${label(dep.claimKind)}`} />
                {indirect && (
                  <div className="indirect-chain">
                    {indirect.citations.map(cit => (
                      <a
                        key={cit.decisionKey}
                        className="indirect-link"
                        href={decisionHref(slice.id, cit.decisionId, dep.claimId)}
                      >
                        <span>
                          Feeds into <strong>{cit.title}</strong> ({cit.matches.length}{" "}
                          {cit.matches.length === 1 ? "option" : "options"})
                        </span>
                        <ArrowRight size={13} />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {!decisionsLoading &&
            directDecisions.length === 0 &&
            fallbackDecisions.length === 0 &&
            downstreamClaims.length === 0 && (
              <div className="graph-empty">
                Not yet cited directly by a decision model or downstream synthesis claim in this slice.
              </div>
            )}
        </div>
      </section>
    </div>
  );
}

export function GraphView({
  stats,
  sliceId,
  claimId,
  section,
  onSelectSlice,
  onFocusClaim,
}: {
  stats: Stats;
  sliceId: string;
  claimId: string;
  section: GraphSection;
  onSelectSlice: (sliceId: string) => void;
  onFocusClaim: (sliceId: string, claimId: string) => void;
}) {
  const slices = [...stats.slices].sort((a, b) => b.claims - a.claims || a.id.localeCompare(b.id));
  const slice = (sliceId ? slices.find(s => s.id === sliceId) : undefined) ?? slices[0];

  const sliceClaimsArgs = slice ? { sliceId: slice.id, sort: "priority" as const, limit: 60 } : ("skip" as const);
  const liveSliceClaims = useQuery(api.searchClaims, sliceClaimsArgs);
  const sliceClaimsData = useSsrFallback(liveSliceClaims, "searchClaims", sliceClaimsArgs);
  const sliceClaims = sliceClaimsData?.items ?? [];

  const activeClaimId = claimId || sliceClaims[0]?.claimId || "";
  const inSliceList = activeClaimId ? sliceClaims.find(c => c.claimId === activeClaimId) : undefined;
  const focusedDirectArgs =
    slice && activeClaimId && sliceClaimsData && !inSliceList
      ? { sliceId: slice.id, claimId: activeClaimId, limit: 1 }
      : ("skip" as const);
  const liveFocusedDirect = useQuery(api.searchClaims, focusedDirectArgs);
  const focusedDirect = useSsrFallback(liveFocusedDirect, "searchClaims", focusedDirectArgs);
  const focusedClaim: ClaimRow | null = inSliceList ?? focusedDirect?.items?.[0] ?? null;

  const downstreamArgs =
    slice && section === "graph" && activeClaimId
      ? { sliceId: slice.id, q: activeClaimId, limit: 50 }
      : ("skip" as const);
  const liveDownstream = useQuery(api.searchClaims, downstreamArgs);
  const downstreamQuery = useSsrFallback(liveDownstream, "searchClaims", downstreamArgs);

  const decisionsArgs =
    slice && (section === "graph" || section === "decision-model") && slice.decisions > 0
      ? { sliceId: slice.id, kind: "decision-model", limit: 150 }
      : ("skip" as const);
  const liveDecisions = useQuery(api.getSlice, decisionsArgs);
  const decisionsQuery = useSsrFallback(liveDecisions, "getSlice", decisionsArgs);

  const sectionArgs =
    slice && (section === "defeater" || section === "cohort" || section === "binding")
      ? { sliceId: slice.id, kind: section, limit: 150 }
      : ("skip" as const);
  const liveSection = useQuery(api.getSlice, sectionArgs);
  const sectionQuery = useSsrFallback(liveSection, "getSlice", sectionArgs);

  if (!slice) return <div className="shell empty">No clinical slices available.</div>;

  const decisionRows: Row[] = decisionsQuery?.sections["decision-model"] ?? [];
  const downstreamClaims = activeClaimId ? findDownstreamClaims(downstreamQuery?.items ?? [], activeClaimId) : [];
  const directDecisions = activeClaimId ? extractDecisionCitations(decisionRows, activeClaimId) : [];
  const indirectDecisions = activeClaimId ? extractIndirectDecisionCitations(decisionRows, downstreamClaims) : [];
  const sectionRows: Row[] = sectionQuery?.sections[section] ?? [];

  return (
    <div className="workspace-wrap" style={{ paddingBottom: 56 }}>
      <section className="graph-header">
        <div className="graph-header-top">
          <div>
            <div className="kicker">
              Reasoning graph <span>/</span> {slice.id}
            </div>
            <h1>{slice.title}</h1>
          </div>
          <div className="graph-picker">
            <select
              aria-label="Choose clinical slice"
              value={slice.id}
              onChange={e => onSelectSlice(e.target.value)}
            >
              {slices.map(s => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.claims} claims · {s.decisions} decisions)
                </option>
              ))}
            </select>
            <a className="u-link" href={filterClaimsHref({ sliceId: slice.id })}>
              Slice claims in ledger <ArrowRight size={13} />
            </a>
          </div>
        </div>

        <div className="tools" style={{ marginTop: 14 }}>
          <div className="switch" role="tablist" aria-label="Graph sections">
            {GRAPH_SECTIONS.map(sec => {
              const n = sec.countKey ? slice[sec.countKey] : undefined;
              return (
                <a
                  key={sec.id}
                  role="tab"
                  className="switch-link"
                  aria-selected={section === sec.id}
                  aria-current={section === sec.id ? "page" : undefined}
                  href={graphHref(slice.id, activeClaimId || undefined, sec.id)}
                >
                  {sec.label}
                  {typeof n === "number" ? ` (${count(n)})` : ""}
                </a>
              );
            })}
          </div>
          <span className="count-readout">
            {count(slice.claims)} claims · {count(slice.decisions)} decisions
            {slice.openDefeaters != null ? ` · ${count(slice.openDefeaters)} open objections` : ""}
          </span>
        </div>
      </section>

      {section === "graph" && (
        <>
          {sliceClaims.length > 0 && (
            <div className="claim-strip" aria-label="Switch focused claim in this slice">
              <label>
                <span>Focused claim</span>
                <select
                  aria-label="Focused claim in slice"
                  value={activeClaimId}
                  onChange={e => onFocusClaim(slice.id, e.target.value)}
                >
                  {sliceClaims.map(c => (
                    <option key={c.key} value={c.claimId}>
                      {c.inDecision ? "★ " : ""}
                      {c.claimId} — {c.statement.slice(0, 88)}
                      {c.statement.length > 88 ? "…" : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          <ArgumentFlow
            slice={slice}
            claim={focusedClaim}
            loading={!sliceClaimsData || (Boolean(activeClaimId) && !inSliceList && focusedDirect === undefined)}
            downstreamClaims={downstreamClaims}
            directDecisions={directDecisions}
            indirectDecisions={indirectDecisions}
            decisionsLoading={slice.decisions > 0 && decisionsQuery === undefined}
          />
        </>
      )}

      {section === "decision-model" && (
        <div className="u-stack" style={{ maxWidth: 960, marginTop: 22 }}>
          {decisionsQuery === undefined && slice.decisions > 0 ? (
            <div className="loading">Loading decision models…</div>
          ) : !decisionRows.length ? (
            <div className="empty">No decision models in this slice.</div>
          ) : (
            decisionRows.map(row => (
              <DecisionCard
                key={row.key}
                row={row}
                sliceId={slice.id}
                highlightClaimId={claimId || undefined}
              />
            ))
          )}
        </div>
      )}

      {section === "claim" && (
        <div className="u-grid" style={{ marginTop: 22 }}>
          {!sliceClaimsData ? (
            <div className="loading">Loading slice claims…</div>
          ) : !sliceClaims.length ? (
            <div className="empty">No claims in this slice.</div>
          ) : (
            sliceClaims.map(c => (
              <UnifiedClaimCard key={c.key} claim={c} focused={c.claimId === activeClaimId} />
            ))
          )}
        </div>
      )}

      {section === "defeater" && (
        <div className="u-stack" style={{ maxWidth: 880, marginTop: 22 }}>
          {sectionQuery === undefined ? (
            <div className="loading">Loading defeaters…</div>
          ) : !sectionRows.length ? (
            <div className="empty">No defeaters recorded in this slice.</div>
          ) : (
            sectionRows.map(row => <UnifiedDefeaterCard key={row.key} row={row} sliceId={slice.id} />)
          )}
        </div>
      )}

      {section === "cohort" && (
        <div className="u-grid" style={{ marginTop: 22 }}>
          {sectionQuery === undefined ? (
            <div className="loading">Loading cohorts…</div>
          ) : !sectionRows.length ? (
            <div className="empty">No cohorts recorded in this slice.</div>
          ) : (
            sectionRows.map(row => <UnifiedCohortCard key={row.key} row={row} />)
          )}
        </div>
      )}

      {section === "binding" && (
        <div className="u-grid" style={{ marginTop: 22 }}>
          {sectionQuery === undefined ? (
            <div className="loading">Loading result bindings…</div>
          ) : !sectionRows.length ? (
            <div className="empty">No result bindings recorded in this slice.</div>
          ) : (
            sectionRows.map(row => <UnifiedBindingCard key={row.key} row={row} />)
          )}
        </div>
      )}
    </div>
  );
}
