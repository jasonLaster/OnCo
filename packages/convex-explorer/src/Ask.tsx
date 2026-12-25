import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "convex/react";
import { api, type ClaimFacets, type ClaimRow, type FacetOption, type Stats } from "./api";
import { claimArgsFromFilters, hasScope, ingestQueryFor, lastChecked, scopeArgsFromFilters, uniqueDecisions } from "./askQuery";
import { assumptionStatus, assumptionStatusLabel, bridgeSummary } from "./claimView";
import { count, label } from "./format";
import { CloseIcon, TransferIcon } from "./icons";
import { buildUrl } from "./router";
import {
  filtersToUrlParams,
  sourceBadge,
  useClaimQueryParser,
  type ParsedClaimFilters,
} from "./SmartClaimSearch";
import { hasTypedTransfer, TRANSFER_CLAIM_KIND } from "./transfer";
import { Skeleton } from "./ui";
import { AnswerPanel, AskForm, Labels, URGENT_NOTICE, useWrittenAnswer } from "./WrittenAnswer";
import { siteUrl } from "./answerClient";

const ENDPOINT = siteUrl(import.meta.env.VITE_CONVEX_URL || "http://127.0.0.1:3210") + "/written-answer";

export const ASK_EXAMPLES: readonly string[] = [
  "I have triple-negative breast cancer with some left after chemo and pembrolizumab. No BRCA mutation. Would adding capecitabine help?",
  "My father is 78 with stage III colon cancer after surgery. Is it worth adding oxaliplatin to his chemo?",
  "My prostate cancer is growing after enzalutamide. Should I have lutetium or cabazitaxel next?",
];

/** A question handed over from another page arrives after the # or in an old ?q= link. It is read once and taken out of the address. */
export function takeQuestion(href: string): { question: string; clean: string } {
  const url = new URL(href);
  const question = (new URLSearchParams(url.hash.replace(/^#/, "")).get("q") ?? url.searchParams.get("q") ?? "").trim();
  return { question, clean: url.pathname };
}

const FILTER_LABELS: ReadonlyArray<[keyof ParsedClaimFilters, string, keyof ClaimFacets | null]> = [
  ["cancer", "Cancer", "cancers"],
  ["subtype", "Subtype", "subtypes"],
  ["setting", "Setting", "settings"],
  ["stage", "Stage", "stages"],
  ["rcb", "RCB / pCR", "rcb"],
  ["drug", "Drug", "drugs"],
  ["target", "Target", "targets"],
  ["payload", "Payload", "payloads"],
  ["endpoint", "Endpoint", "endpoints"],
  ["claimKind", "Kind", "claimKinds"],
  ["signal", "Signal", null],
  ["q", "Text", null],
];

function readFilters(f: ParsedClaimFilters, facets: ClaimFacets | null | undefined) {
  const out: { key: keyof ParsedClaimFilters; dim: string; text: string }[] = [];
  for (const [key, dim, optionsKey] of FILTER_LABELS) {
    const v = f[key];
    if (typeof v !== "string" || !v.trim()) continue;
    const opts: readonly FacetOption[] = optionsKey ? (facets?.[optionsKey] ?? []) : [];
    out.push({ key, dim, text: key === "q" ? `“${v}”` : (opts.find(o => o.value === v)?.label ?? label(v)) });
  }
  if (f.onlyDecisions) out.push({ key: "onlyDecisions", dim: "Decision models", text: "Only" });
  if (f.onlyConflicts) out.push({ key: "onlyConflicts", dim: "Source conflicts", text: "Only" });
  return out;
}

function withoutKeys(f: ParsedClaimFilters, keys: readonly (keyof ParsedClaimFilters)[]): ParsedClaimFilters {
  const out = { ...f };
  for (const k of keys) delete out[k];
  return out;
}

const claimHref = (id: string) => buildUrl("claims", "", { claimId: id });

function Section({ title, kicker, children, tone }: { title: string; kicker?: ReactNode; children: ReactNode; tone?: string }) {
  return (
    <section className={"ask-section" + (tone ? " is-" + tone : "")} aria-label={title}>
      <div className="ask-section-head">
        <h2>{title}</h2>
        {kicker && <span className="ask-section-kicker">{kicker}</span>}
      </div>
      {children}
    </section>
  );
}

function Tile({ value, label: name, note, href, tone }: { value: ReactNode; label: string; note?: string; href?: string; tone?: string }) {
  const body = (
    <>
      <span className="ask-tile-value">{value}</span>
      <span className="ask-tile-label">{name}</span>
      {note && <span className="ask-tile-note">{note}</span>}
    </>
  );
  return href ? (
    <a className={"ask-tile" + (tone ? " is-" + tone : "")} href={href}>
      {body}
    </a>
  ) : (
    <div className={"ask-tile" + (tone ? " is-" + tone : "")}>{body}</div>
  );
}

function ClaimLine({ row, children }: { row: ClaimRow; children?: ReactNode }) {
  return (
    <li className="ask-claim">
      <div className="ask-claim-meta">
        <span className="badge">{label(row.claimKind)}</span>
        {row.hasConflict && <span className="badge badge-conflict">Source conflict</span>}
        {row.inDecision && <span className="badge badge-sage">In a decision model</span>}
        <code>{row.claimId}</code>
      </div>
      <a className="ask-claim-statement" href={claimHref(row.claimId)}>
        {row.statement}
      </a>
      {children}
    </li>
  );
}

export function Ask({ stats }: { stats: Stats }) {
  const [draft, setDraft] = useState("");
  const [q, setQ] = useState("");
  const parser = useClaimQueryParser(true);
  const { state, closed, ask } = useWrittenAnswer(ENDPOINT);
  const { run } = parser;

  useEffect(() => {
    const take = () => {
      const { question, clean } = takeQuestion(location.href);
      if (!question) return;
      setDraft(question);
      history.replaceState(null, "", clean);
    };
    take();
    window.addEventListener("hashchange", take);
    return () => window.removeEventListener("hashchange", take);
  }, []);

  const submit = (question: string) => {
    setQ(question);
    void run(question);
    if (!closed) ask(question);
  };
  // A question the server sent back for editing has personal details in it: do not go on searching with it.
  const showRecords = q && !(state.kind === "stopped" && state.edit);

  const parsed = parser.result && parser.result.query === q ? parser.result : null;
  // Filters the reader removed from the parser's reading, to widen the search without retyping the question.
  const [dropped, setDropped] = useState<{ q: string; keys: (keyof ParsedClaimFilters)[] }>({ q: "", keys: [] });
  const droppedKeys = dropped.q === q ? dropped.keys : [];
  const filters = parsed ? withoutKeys(parsed.filters, droppedKeys) : null;
  const scoped = Boolean(filters && hasScope(filters));
  const matched = useQuery(api.searchClaims, filters ? { ...claimArgsFromFilters(filters), limit: 40 } : "skip");
  const gaps = useQuery(
    api.searchClaims,
    filters && scoped ? { ...scopeArgsFromFilters(filters), claimKind: "absence", limit: 20 } : "skip",
  );
  const transfers = useQuery(
    api.searchClaims,
    filters && scoped ? { ...scopeArgsFromFilters(filters), claimKind: TRANSFER_CLAIM_KIND, limit: 60 } : "skip",
  );

  const typed = (transfers?.items ?? []).filter(hasTypedTransfer);
  const contested = typed.filter(r => (r.assumptions ?? []).some(a => a.status === "contested")).length;
  const decisions = uniqueDecisions(matched?.items ?? []);
  const ingestQ = ingestQueryFor(q, filters);
  const claimsUrl = filters ? buildUrl("claims", "", filtersToUrlParams(filters)) : buildUrl("claims");
  const transferUrl = filters
    ? buildUrl("claims", "", { ...scopeArgsFromFilters(filters), transfer: "typed" })
    : buildUrl("claims", "", { transfer: "typed" });
  const read = parsed ? readFilters(parsed.filters, stats.claimFacets) : [];
  const toggleKey = (key: keyof ParsedClaimFilters) =>
    setDropped({ q, keys: droppedKeys.includes(key) ? droppedKeys.filter(k => k !== key) : [...droppedKeys, key] });

  return (
    <div className="claims-page ask-page">
      <div className="ask-column">
        <div className="ask-header">
          <h1>Ask about a cancer treatment decision</h1>
          <Labels />
          <p>
            An AI model reads the published studies, trial registries and drug labels, then writes a short answer: what
            decides it, what the evidence shows and does not show, what to do this week and what to ask. A program then
            looks up every study number and figure in its source. It is not medical advice.
          </p>
          <p className="wa-urgent">{URGENT_NOTICE}</p>
        </div>

        <AskForm draft={draft} setDraft={setDraft} busy={state.kind === "writing"} closed={closed} onAsk={submit} />
        {!q && (
          <div className="ask-examples" role="group" aria-label="Example questions">
            {ASK_EXAMPLES.map(ex => (
              <button key={ex} type="button" className="preset-pill" onClick={() => setDraft(ex)}>
                {ex}
              </button>
            ))}
          </div>
        )}

        <AnswerPanel state={state} />

        {showRecords && (
          <div className="ask-records-head">
            <h2>What OnCo's own records hold</h2>
            <p>
              Matched by word lists, with no AI model. These are the claims, untested questions and decision models in
              OnCo's evidence graph; the written answer above does not use them.
            </p>
          </div>
        )}
        {showRecords && parser.error && (
          <p className="interpret-status is-error" role="alert">
            {parser.error}
          </p>
        )}
        {showRecords && !parsed && !parser.error && <Skeleton />}

        {showRecords && parsed && filters && (
          <>
            <Section title="How OnCo read it" kicker={<span className="interpret-badge">{sourceBadge(parsed)}</span>}>
              {read.length > 0 ? (
                <div className="ask-read" aria-label="Filters applied">
                  <span className="quick-views-label">Filters applied</span>
                  {read.map(r => {
                    const off = droppedKeys.includes(r.key);
                    return (
                      <span key={r.key} className={"filter-chip" + (off ? " is-dropped" : "")}>
                        <span className="chip-dim">{r.dim}:</span> {r.text}
                        <button
                          type="button"
                          className="chip-remove"
                          aria-pressed={off}
                          aria-label={off ? `Restore the ${r.dim} filter` : `Drop the ${r.dim} filter`}
                          title={off ? "Restore this filter" : "Drop this filter to widen the search"}
                          onClick={() => toggleKey(r.key)}
                        >
                          {off ? "↺" : <CloseIcon small />}
                        </button>
                      </span>
                    );
                  })}
                  <a className="card-link" href={claimsUrl}>
                    Refine in Claims →
                  </a>
                </div>
              ) : null}
              <p className="ask-explanation">
                <span className="ask-explanation-label">Parser’s note:</span> {parsed.explanation}
              </p>
              {read.length > 0 && matched && matched.totalMatched === 0 && read.length > droppedKeys.length && (
                <p className="ask-muted">No claim matches all of these filters. Drop one above to widen the search.</p>
              )}
              {read.length === 0 && (
                <p className="ask-muted">
                  It found no cancer, drug, biomarker or endpoint it recognises. Try naming one, or use the filter menu in{" "}
                  <a href={buildUrl("claims")}>Claims</a>.
                </p>
              )}
            </Section>

            <div className="ask-tiles">
              <Tile
                value={matched ? count(matched.totalMatched) + (matched.truncated ? "+" : "") : "…"}
                label="matching claims"
                note={decisions.length ? `${decisions.length} decision ${decisions.length === 1 ? "model" : "models"} cite them` : undefined}
                href={claimsUrl}
              />
              <Tile
                value={!scoped ? "–" : gaps ? count(gaps.items.length) + (gaps.hasMore ? "+" : "") : "…"}
                label="logged evidence gaps"
                note={scoped ? "searches that found no direct test" : "name a cancer or drug to look"}
                tone={gaps?.items.length ? "amber" : undefined}
              />
              <Tile
                value={!scoped ? "–" : transfers ? count(typed.length) : "…"}
                label="typed transfers"
                note={contested ? `${contested} with a contested assumption` : scoped ? "claims carried across settings" : undefined}
                href={scoped ? transferUrl : undefined}
                tone={contested ? "amber" : undefined}
              />
            </div>

            <Section
              title="What has not been tested"
              tone="amber"
              kicker={scoped ? "Absence claims: dated registry and literature searches" : undefined}
            >
              {!scoped ? (
                <p className="ask-muted">
                  Name a cancer, a subtype or a drug and OnCo will list the comparisons its logged searches found untested.
                </p>
              ) : !gaps ? (
                <Skeleton />
              ) : gaps.items.length === 0 ? (
                <p className="ask-muted">
                  No logged search for an untested comparison matches this question. That is not evidence that it has been
                  tested: it means no one has recorded the search here.
                </p>
              ) : (
                <ul className="ask-list">
                  {gaps.items.map(row => {
                    const on = lastChecked(row);
                    return (
                      <ClaimLine key={row.key} row={row}>
                        {on && <span className="ask-claim-note">Last searched {on}</span>}
                      </ClaimLine>
                    );
                  })}
                </ul>
              )}
            </Section>

            {scoped && (
              <Section
                title="Assumptions that carry evidence here"
                kicker={
                  typed.length > 0 ? (
                    <a className="card-link" href={transferUrl}>
                      All typed transfers →
                    </a>
                  ) : undefined
                }
              >
                {!transfers ? (
                  <Skeleton />
                ) : typed.length === 0 ? (
                  <p className="ask-muted">No claim in scope carries its estimate across settings with a typed assumption.</p>
                ) : (
                  <ul className="ask-list">
                    {typed.slice(0, 8).map(row => {
                      const summary = bridgeSummary(row.assumptions ?? []);
                      return (
                        <ClaimLine key={row.key} row={row}>
                          <div className="ask-assumptions">
                            <TransferIcon />
                            <span className={"badge transfer-status is-" + summary.status}>
                              {assumptionStatusLabel(summary.status)}
                            </span>
                            {(row.assumptions ?? []).map(a => (
                              <code key={a.id} className={"ask-assumption is-" + assumptionStatus(a.status)} title={a.statement}>
                                {a.id}
                              </code>
                            ))}
                            {(row.compositions ?? []).length > 0 && (
                              <a className="card-link" href={claimHref(row.claimId)}>
                                Composed estimate · try what-if →
                              </a>
                            )}
                          </div>
                          {(row.assumptions ?? [])
                            .filter(a => a.untestedPer)
                            .map(a => (
                              <a key={a.id} className="transfer-untested" href={claimHref(a.untestedPer!)}>
                                <span className="transfer-untested-label">Untested:</span> <code>{a.untestedPer}</code> →
                              </a>
                            ))}
                        </ClaimLine>
                      );
                    })}
                  </ul>
                )}
              </Section>
            )}

            {decisions.length > 0 && (
              <Section title="Decision models that use this evidence">
                <ul className="ask-decisions">
                  {decisions.map(d => (
                    <li key={d.sliceId + "/" + d.id}>
                      <a
                        className="badge badge-sage"
                        href={buildUrl("slices", d.sliceId, { kind: "decision-model", decision: d.id })}
                      >
                        {d.title} →
                      </a>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            <Section
              title="Closest claims"
              kicker={
                matched && matched.totalMatched > 0 ? (
                  <a className="card-link" href={claimsUrl}>
                    Open all {count(matched.totalMatched)}
                    {matched.truncated ? "+" : ""} in Claims →
                  </a>
                ) : undefined
              }
            >
              {!matched ? (
                <Skeleton />
              ) : matched.items.length === 0 ? (
                <p className="ask-muted">No claim matches every filter. Remove one in Claims to widen the search.</p>
              ) : (
                <ul className="ask-list">
                  {matched.items.slice(0, 6).map(row => (
                    <ClaimLine key={row.key} row={row} />
                  ))}
                </ul>
              )}
            </Section>

            <section className="ask-ingest" aria-label="Pending papers">
              <div>
                <h2>Is newer evidence waiting to be read?</h2>
                <p>
                  The ingest queue lists public papers OnCo has found but not yet extracted. Search it for{" "}
                  <code>{ingestQ || "your topic"}</code> to see whether a relevant paper is pending.
                </p>
              </div>
              <a className="btn-secondary" href={buildUrl("ingest", "", { q: ingestQ || undefined })}>
                Check the ingest queue →
              </a>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
