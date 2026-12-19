import { useState } from "react";
import { useQuery } from "convex/react";
import { api, type ClaimRow, type Fields, type Row, type Slice, type Stats } from "./api";
import { count, formatPaperResultEstimate, label, text } from "./format";
import { buildHash, setParams } from "./router";
import { Empty, Heading, HistoryButton, SearchBox, Skeleton, Tag } from "./ui";
import { EvidenceCard } from "./Evidence";
import {
  claimIdFromRow,
  extractDecisionCitations,
  extractIndirectDecisionCitations,
  findDownstreamClaims,
  matchesClaimRow,
  type DecisionCitation,
  type DecisionCitationRole,
  type IndirectDecisionCitation,
} from "./sliceGraph";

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

function roleLabel(role: DecisionCitationRole): string {
  return role === "for" ? "Argument for" : role === "against" ? "Argument against" : "Uncertainty";
}

function DecisionCitationList({
  sliceId,
  claimId,
  citations,
  compact = false,
}: {
  sliceId: string;
  claimId: string;
  citations: DecisionCitation[];
  compact?: boolean;
}) {
  return (
    <div className="claim-graph-list">
      {citations.map(cit => (
        <div key={cit.decisionKey} className="claim-graph-item claim-graph-decision">
          <div className="spread">
            <strong className="claim-graph-item-title">{cit.title}</strong>
            <a
              className="claim-graph-jump"
              href={buildHash("slices", sliceId, {
                kind: "decision-model",
                decision: cit.decisionId,
                claim: claimId,
              })}
            >
              Open decision →
            </a>
          </div>
          <div className="meta">
            <code>{cit.decisionId}</code> · {cit.matches.length}{" "}
            {cit.matches.length === 1 ? "option citation" : "option citations"}
          </div>
          <ul className="claim-graph-options">
            {cit.matches.slice(0, compact ? 4 : 12).map((m, idx) => (
              <li key={`${m.optionId}-${m.role}-${idx}`} className="claim-graph-option">
                <div className="claim-graph-option-head">
                  <span className={`claim-role-pill is-${m.role}`}>{roleLabel(m.role)}</span>
                  <span className="claim-graph-option-label">{m.optionLabel}</span>
                  <code>{m.optionId}</code>
                </div>
                {m.summary && <p className="claim-graph-option-summary">{m.summary}</p>}
              </li>
            ))}
          </ul>
          {compact && cit.matches.length > 4 && (
            <div className="meta">+{cit.matches.length - 4} more option citations in this decision model</div>
          )}
        </div>
      ))}
    </div>
  );
}

export function ClaimGraphPanel({
  slice,
  claimId,
  claim,
  loading,
  downstreamClaims,
  directDecisions,
  indirectDecisions,
  decisionsLoading,
  onClear,
  onOpenDefeaters,
}: {
  slice: Slice;
  claimId: string;
  claim: ClaimRow | null;
  loading: boolean;
  downstreamClaims: ClaimRow[];
  directDecisions: DecisionCitation[];
  indirectDecisions: IndirectDecisionCitation[];
  decisionsLoading: boolean;
  onClear?: () => void;
  onOpenDefeaters?: () => void;
}) {
  const searches = Array.isArray(claim?.body?.searches) ? claim.body.searches : [];
  const openDefeaters = claim?.defeaters.filter(d => d.status === "open") ?? [];
  const directDecisionIds = new Set(directDecisions.map(d => d.decisionId));
  const fallbackDecisions = (claim?.decisions ?? []).filter(d => !directDecisionIds.has(d.id));
  const indirectByClaim = new Map(indirectDecisions.map(item => [item.viaClaimId, item]));
  const totalDirectOptions = directDecisions.reduce((n, d) => n + d.matches.length, 0);
  const totalIndirectDecisions = new Set(indirectDecisions.flatMap(i => i.citations.map(c => c.decisionId))).size;

  return (
    <section className="panel pad claim-graph-panel" aria-label={`Graph context for ${claimId}`}>
      <div className="spread claim-graph-head">
        <div className="line">
          <span className="signal-pill decision">Focused claim</span>
          <code>{claimId}</code>
          {claim && (
            <span className="meta">
              {claim.evidenceItems.length} {claim.evidenceItems.length === 1 ? "result" : "results"} ·{" "}
              {claim.premises.length} {claim.premises.length === 1 ? "premise" : "premises"} →{" "}
              {downstreamClaims.length} downstream {downstreamClaims.length === 1 ? "claim" : "claims"} ·{" "}
              {directDecisions.length + fallbackDecisions.length} direct{" "}
              {directDecisions.length + fallbackDecisions.length === 1 ? "decision" : "decisions"}
              {totalIndirectDecisions > 0 ? ` (+${totalIndirectDecisions} via synthesis)` : ""}
            </span>
          )}
        </div>
        <div className="line">
          <a className="claim-graph-jump" href={buildHash("claims", "", { sliceId: slice.id, claimId })}>
            Open in Claim viewer →
          </a>
          {onClear && (
            <button type="button" className="subtle" onClick={onClear}>
              Clear focus
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <p className="meta">Loading claim neighborhood…</p>
      ) : !claim ? (
        <p className="meta">
          Claim <code>{claimId}</code> was not found in slice <code>{slice.id}</code>.
        </p>
      ) : (
        <div className="claim-graph-grid">
          <div className="claim-graph-col">
            <div className="claim-graph-col-head">
              <span className="claim-graph-step">1 · Upstream</span>
              <strong>Evidence &amp; premises</strong>
            </div>

            {claim.evidenceItems.length > 0 && (
              <div className="claim-graph-list">
                {claim.evidenceItems.map(ev => {
                  const est = ev.body ? formatPaperResultEstimate(ev.body) : "";
                  return (
                    <div key={ev.key || ev.resultId} className="claim-graph-item">
                      <div className="spread">
                        <span className="claim-graph-kind">Paper result</span>
                        {ev.paperId ? (
                          <a className="claim-graph-jump" href={buildHash("entity", ev.paperId)}>
                            {ev.pmid ? `PMID ${ev.pmid}` : "Paper"} →
                          </a>
                        ) : (
                          ev.pmid && <span className="meta">PMID {ev.pmid}</span>
                        )}
                      </div>
                      <div className="claim-graph-item-title">
                        {ev.paperTitle || ev.resultId}
                        {ev.paperYear ? ` (${ev.paperYear})` : ""}
                      </div>
                      {est && <div className="claim-graph-estimate">{est}</div>}
                      <div className="meta">
                        <code>{ev.resultId || ev.key}</code>
                        {ev.hasConflict && <span className="claim-graph-warn"> · Source conflict</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {claim.premises.length > 0 && (
              <div className="claim-graph-list">
                {claim.premises.map(p => (
                  <div key={p.id} className="claim-graph-item">
                    <div className="spread">
                      <span className="claim-graph-kind">Premise · {label(p.kind)}</span>
                      <a
                        className="claim-graph-jump"
                        href={buildHash("slices", p.sliceId, { kind: "claim", claim: p.id })}
                      >
                        Focus premise →
                      </a>
                    </div>
                    <p className="claim-graph-stmt">{p.statement}</p>
                    <div className="meta">
                      <code>{p.id}</code>
                      {p.sliceId !== slice.id && <> · {p.sliceId}</>}
                      {p.openDefeatersCount > 0 && (
                        <span className="claim-graph-warn">
                          {" "}
                          · {p.openDefeatersCount} open {p.openDefeatersCount === 1 ? "defeater" : "defeaters"}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {claim.evidenceItems.length === 0 && claim.premises.length === 0 && (
              <div className="claim-graph-empty">
                {searches.length > 0
                  ? `Supported by ${searches.length} logged registry ${searches.length === 1 ? "search" : "searches"} (no direct paper result).`
                  : "No linked paper results or premise claims recorded."}
              </div>
            )}
          </div>

          <div className="claim-graph-col is-center">
            <div className="claim-graph-col-head">
              <span className="claim-graph-step">2 · Claim</span>
              <strong>{label(claim.claimKind)} claim</strong>
            </div>
            <div className="claim-graph-focus-card">
              <div className="line">
                <Tag>{label(claim.claimKind)}</Tag>
                {claim.endpoint && <Tag>{label(claim.endpoint)}</Tag>}
                {claim.hasConflict && <span className="claim-role-pill is-against">Source conflict</span>}
                {claim.assumptions && claim.assumptions.length > 0 && (
                  <span className="claim-role-pill is-uncertainty">
                    {claim.assumptions.length} typed{" "}
                    {claim.assumptions.length === 1 ? "assumption" : "assumptions"}
                  </span>
                )}
              </div>
              <h3 className="claim-graph-main-statement">{claim.statement}</h3>
              <div className="claim-graph-facets">
                {[
                  claim.cancer && label(claim.cancer),
                  ...claim.subtypes.map(label),
                  ...claim.settings.slice(0, 2).map(label),
                  ...claim.drugs.slice(0, 4).map(label),
                ]
                  .filter(Boolean)
                  .map((chip, idx) => (
                    <span key={idx} className="claim-graph-chip">
                      {chip}
                    </span>
                  ))}
              </div>

              {claim.defeaters.length > 0 ? (
                <div className="claim-graph-defeaters">
                  <div className="spread">
                    <strong>
                      Defeaters ({openDefeaters.length} open / {claim.defeaters.length} total)
                    </strong>
                    {onOpenDefeaters && (
                      <button type="button" className="subtle" onClick={onOpenDefeaters}>
                        Slice defeaters →
                      </button>
                    )}
                  </div>
                  <ul>
                    {claim.defeaters.slice(0, 4).map(d => (
                      <li key={d.id}>
                        <span className={`claim-role-pill ${d.status === "open" ? "is-against" : "is-neutral"}`}>
                          {label(d.status)}
                        </span>{" "}
                        <span>{d.statement}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="meta">No defeaters recorded on this claim.</div>
              )}
            </div>
          </div>

          <div className="claim-graph-col">
            <div className="claim-graph-col-head">
              <span className="claim-graph-step">3 · Downstream</span>
              <strong>
                Decisions &amp; dependent claims
                {totalDirectOptions > 0 && (
                  <small>
                    {" "}
                    ({totalDirectOptions} direct {totalDirectOptions === 1 ? "citation" : "citations"})
                  </small>
                )}
              </strong>
            </div>

            {decisionsLoading && directDecisions.length === 0 ? (
              <div className="claim-graph-empty">Checking decision models in {slice.id}…</div>
            ) : directDecisions.length > 0 ? (
              <DecisionCitationList sliceId={slice.id} claimId={claim.claimId} citations={directDecisions} />
            ) : fallbackDecisions.length > 0 ? (
              <div className="claim-graph-list">
                {fallbackDecisions.map(dec => (
                  <div key={dec.sliceId + "/" + dec.id} className="claim-graph-item claim-graph-decision">
                    <div className="spread">
                      <strong className="claim-graph-item-title">{dec.title}</strong>
                      <a
                        className="claim-graph-jump"
                        href={buildHash("slices", dec.sliceId, {
                          kind: "decision-model",
                          decision: dec.id,
                          claim: claim.claimId,
                        })}
                      >
                        Open decision →
                      </a>
                    </div>
                    <div className="meta">
                      <code>{dec.id}</code>
                      {dec.sliceId !== slice.id ? ` · slice ${dec.sliceId}` : ""}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {downstreamClaims.length > 0 && (
              <div className="claim-graph-subhead">
                Dependent claims citing <code>{claim.claimId}</code> ({downstreamClaims.length})
              </div>
            )}

            {downstreamClaims.length > 0 && (
              <div className="claim-graph-list">
                {downstreamClaims.map(dep => {
                  const indirect = indirectByClaim.get(dep.claimId);
                  return (
                    <div key={dep.key} className="claim-graph-item">
                      <div className="spread">
                        <span className="claim-graph-kind">Synthesis · {label(dep.claimKind)}</span>
                        <a
                          className="claim-graph-jump"
                          href={buildHash("slices", dep.sliceId, { kind: "claim", claim: dep.claimId })}
                        >
                          Focus claim →
                        </a>
                      </div>
                      <p className="claim-graph-stmt">{dep.statement}</p>
                      <div className="meta">
                        <code>{dep.claimId}</code>
                        {dep.inDecision && (
                          <>
                            {" "}
                            ·{" "}
                            <strong>
                              Feeds into {dep.decisions.length}{" "}
                              {dep.decisions.length === 1 ? "decision model" : "decision models"}
                            </strong>
                          </>
                        )}
                      </div>
                      {indirect && (
                        <div className="claim-graph-indirect">
                          {indirect.citations.map(cit => (
                            <div key={cit.decisionKey} className="claim-graph-indirect-row">
                              <span>
                                → <strong>{cit.title}</strong> ({cit.matches.length}{" "}
                                {cit.matches.length === 1 ? "option" : "options"}:{" "}
                                {cit.matches
                                  .slice(0, 3)
                                  .map(m => m.optionLabel)
                                  .join("; ")}
                                {cit.matches.length > 3 ? ` +${cit.matches.length - 3} more` : ""})
                              </span>
                              <a
                                className="claim-graph-jump"
                                href={buildHash("slices", slice.id, {
                                  kind: "decision-model",
                                  decision: cit.decisionId,
                                  claim: dep.claimId,
                                })}
                              >
                                Inspect →
                              </a>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {!decisionsLoading &&
              directDecisions.length === 0 &&
              fallbackDecisions.length === 0 &&
              downstreamClaims.length === 0 && (
                <div className="claim-graph-empty">
                  Not yet cited directly by a decision model or downstream synthesis claim in this slice.
                </div>
              )}
          </div>
        </div>
      )}
    </section>
  );
}

export function DecisionClaimTrace({
  sliceId,
  claimId,
  directCitations,
  indirectCitations,
}: {
  sliceId: string;
  claimId: string;
  directCitations: DecisionCitation[];
  indirectCitations: IndirectDecisionCitation[];
}) {
  const hasDirect = directCitations.length > 0;
  const hasIndirect = indirectCitations.length > 0;
  return (
    <section className="panel pad claim-trace-callout" aria-label={`Citations of ${claimId} in decision model`}>
      <div className="spread">
        <div className="line">
          <span className="signal-pill decision">Tracing claim</span>
          <code>{claimId}</code>
          <span className="meta">
            {hasDirect
              ? `${directCitations.reduce((n, c) => n + c.matches.length, 0)} direct option citation(s)`
              : "No direct option citation"}
            {hasIndirect ? ` · ${indirectCitations.length} indirect path(s) via synthesis claims` : ""}
          </span>
        </div>
        <div className="line">
          <a className="claim-graph-jump" href={buildHash("slices", sliceId, { kind: "claim", claim: claimId })}>
            ← Back to claim graph
          </a>
          <a className="claim-graph-jump" href={buildHash("claims", "", { sliceId, claimId })}>
            Claim viewer →
          </a>
        </div>
      </div>

      {hasDirect && <DecisionCitationList sliceId={sliceId} claimId={claimId} citations={directCitations} />}

      {hasIndirect && (
        <div className="claim-trace-indirect">
          <div className="claim-graph-subhead">
            Indirectly feeds into this decision via synthesis{" "}
            {indirectCitations.length === 1 ? "claim" : "claims"}
          </div>
          {indirectCitations.map(item => (
            <div key={item.viaClaimId} className="claim-graph-item">
              <div className="spread">
                <span>
                  Via <code>{item.viaClaimId}</code> ({label(item.viaKind)}): {item.viaStatement}
                </span>
                <a
                  className="claim-graph-jump"
                  href={buildHash("slices", sliceId, { kind: "claim", claim: item.viaClaimId })}
                >
                  Focus synthesis →
                </a>
              </div>
              <DecisionCitationList sliceId={sliceId} claimId={item.viaClaimId} citations={item.citations} compact />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Workbench({
  slice,
  requested,
  selectedDecision,
  selectedClaim,
}: {
  slice: Slice;
  requested: string | null;
  selectedDecision: string | null;
  selectedClaim: string | null;
}) {
  const effectiveRequested = requested ?? (selectedDecision ? "decision-model" : selectedClaim ? "claim" : null);
  const [kind, field] =
    sections.find(([k]) => k === effectiveRequested) ?? sections.find(([, f]) => slice[f] > 0) ?? sections[0];
  const data = useQuery(api.getSlice, { sliceId: slice.id, kind, limit: 150 });
  const rawRows = data?.sections[kind];

  const decisionTarget = kind === "decision-model" && selectedDecision ? selectedDecision.trim() : "";
  const claimTarget = selectedClaim ? selectedClaim.trim() : "";
  const matchedDecision =
    decisionTarget && rawRows ? rawRows.find(r => matchesDecision(r, slice.id, decisionTarget)) : undefined;

  const focusedClaimQuery = useQuery(
    api.searchClaims,
    claimTarget ? { sliceId: slice.id, claimId: claimTarget, limit: 1 } : "skip",
  );
  const downstreamQuery = useQuery(
    api.searchClaims,
    claimTarget ? { sliceId: slice.id, q: claimTarget, limit: 50 } : "skip",
  );
  const sliceDecisionsQuery = useQuery(
    api.getSlice,
    claimTarget && kind !== "decision-model" && slice.decisions > 0
      ? { sliceId: slice.id, kind: "decision-model", limit: 150 }
      : "skip",
  );

  const focusedClaim = focusedClaimQuery?.items?.[0] ?? null;
  const downstreamClaims = claimTarget ? findDownstreamClaims(downstreamQuery?.items ?? [], claimTarget) : [];
  const decisionRows: Row[] =
    kind === "decision-model"
      ? (matchedDecision ? [matchedDecision] : rawRows ?? [])
      : (sliceDecisionsQuery?.sections["decision-model"] ?? []);
  const directDecisions = claimTarget ? extractDecisionCitations(decisionRows, claimTarget) : [];
  const indirectDecisions = claimTarget ? extractIndirectDecisionCitations(decisionRows, downstreamClaims) : [];
  const decisionsLoading =
    Boolean(claimTarget && slice.decisions > 0) &&
    (kind === "decision-model" ? data === undefined : sliceDecisionsQuery === undefined);

  const matchedClaimInList =
    kind === "claim" && claimTarget && rawRows ? rawRows.find(r => matchesClaimRow(r, slice.id, claimTarget)) : undefined;
  const synthesizedClaimRow: Row | null =
    kind === "claim" && claimTarget && !matchedClaimInList && focusedClaim
      ? {
          kind: "claim",
          key: focusedClaim.key,
          rev: focusedClaim.rev,
          group: focusedClaim.sliceId,
          body: focusedClaim.body,
        }
      : null;

  const focusedRowKey =
    kind === "decision-model"
      ? matchedDecision?.key
      : kind === "claim"
        ? (matchedClaimInList?.key ?? synthesizedClaimRow?.key)
        : undefined;

  const rows: Row[] | undefined = !rawRows
    ? undefined
    : kind === "decision-model" && matchedDecision
      ? [matchedDecision, ...rawRows.filter(r => r !== matchedDecision)]
      : kind === "claim" && matchedClaimInList
        ? [matchedClaimInList, ...rawRows.filter(r => r !== matchedClaimInList)]
        : kind === "claim" && synthesizedClaimRow
          ? [synthesizedClaimRow, ...rawRows]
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
              onClick={() =>
                setParams({
                  kind: k,
                  decision: k === "decision-model" ? selectedDecision || undefined : undefined,
                  claim: k === "claim" || k === "decision-model" ? selectedClaim || undefined : undefined,
                })
              }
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

      {kind === "decision-model" && claimTarget && (
        <DecisionClaimTrace
          sliceId={slice.id}
          claimId={claimTarget}
          directCitations={directDecisions}
          indirectCitations={indirectDecisions}
        />
      )}

      {kind === "claim" && claimTarget && (
        <ClaimGraphPanel
          slice={slice}
          claimId={claimTarget}
          claim={focusedClaim}
          loading={focusedClaimQuery === undefined}
          downstreamClaims={downstreamClaims}
          directDecisions={directDecisions}
          indirectDecisions={indirectDecisions}
          decisionsLoading={decisionsLoading}
          onClear={() => setParams({ claim: undefined })}
          onOpenDefeaters={() => setParams({ kind: "defeater", claim: undefined, decision: undefined })}
        />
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
          {rows.map(r => {
            const isFocused = Boolean(focusedRowKey && r.key === focusedRowKey);
            const rowClaimId = kind === "claim" ? claimIdFromRow(r) : "";
            return (
              <EvidenceCard
                row={r}
                key={kind + ":" + r.key}
                focused={isFocused}
                extraAction={
                  kind === "claim" && !isFocused && rowClaimId
                    ? {
                        href: buildHash("slices", slice.id, { kind: "claim", claim: rowClaimId }),
                        label: "View in graph →",
                      }
                    : undefined
                }
              />
            );
          })}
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
                {s.claims} claims · {s.openDefeaters != null ? `${s.openDefeaters} open / ` : ""}
                {s.defeaters} defeaters
              </span>
            </a>
          ))}
        </aside>
        {current ? (
          <Workbench
            slice={current}
            requested={params.get("kind")}
            selectedDecision={params.get("decision")}
            selectedClaim={params.get("claim")}
          />
        ) : (
          <Empty>Slice unavailable.</Empty>
        )}
      </div>
    </>
  );
}
