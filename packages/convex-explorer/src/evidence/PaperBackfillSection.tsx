import { useEffect, useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import {
  backfillFieldLabel,
  buildPrototypeFeedbackDraft,
  formatBackfillValue,
  loadPaperBackfillForPmid,
  PAPER_BACKFILL_AUDITED_TIER,
  PAPER_BACKFILL_INFERRED_TIER,
  PAPER_BACKFILL_QUOTED_TIER,
  type CompactBackfillEntry,
  type PaperBackfillRecord,
} from "./prototypeFeedback";
import { useReaderFeedback } from "./ReaderFeedback";

const INITIAL_VISIBLE_ROWS = 12;

type GroupedBackfillEntry = {
  entry: CompactBackfillEntry;
  formatted: string;
  quote: string;
  count: number;
};

function groupDuplicateEntries(entries: CompactBackfillEntry[], quotes: string[]): GroupedBackfillEntry[] {
  const byKey = new Map<string, GroupedBackfillEntry>();
  for (const entry of entries) {
    const formatted = formatBackfillValue(entry.f, entry.v);
    const quote = quotes[entry.q] ?? "";
    const key = `${entry.t}|${entry.f}|${entry.a ?? 0}|${formatted}|${quote}`;
    const prev = byKey.get(key);
    if (prev) prev.count++;
    else byKey.set(key, { entry, formatted, quote, count: 1 });
  }
  return [...byKey.values()];
}

function paperSourceUrl(pmid: string, pmcid?: string): { label: string; url: string } {
  if (pmcid) {
    return { label: pmcid, url: `https://europepmc.org/article/PMC/${pmcid}` };
  }
  return { label: `PMID ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` };
}

/**
 * Lazy-loaded paper backfill display & feedback section for Paper / Entity pages.
 *
 * Shows:
 *   1. All quoted paper backfill fields (10 fields including Table 1 baseline rows),
 *      badged `Audited` (where full-audited in provenance.jsonl) and `Quoted from paper`,
 *      with verbatim quote, source link, and per-value `Feedback` link.
 *   2. Inferred paper values in a clearly separated collapsible section badged
 *      `Inferred, no verbatim quote — feedback wanted`, with explicit disclaimer that
 *      they never feed reasoning/Lean, plus per-value `Feedback` link.
 *
 * Hard invariants:
 *   - Zero extra Convex reads (loads static sharded JSON under `/data/paper-backfill/`).
 *   - Display & feedback only.
 */
export function PaperBackfillSection({
  pmid,
  paperTitle,
  entityId,
  initialRecord,
}: {
  pmid?: string | null;
  paperTitle?: string;
  entityId?: string;
  initialRecord?: PaperBackfillRecord | null;
}) {
  const [record, setRecord] = useState<PaperBackfillRecord | null>(initialRecord ?? null);
  const { openFeedback } = useReaderFeedback();
  const [showAllQuoted, setShowAllQuoted] = useState(false);
  const [showAllBaseline, setShowAllBaseline] = useState(false);
  const [showAllInferred, setShowAllInferred] = useState(false);

  useEffect(() => {
    if (initialRecord !== undefined) {
      setRecord(initialRecord);
      return;
    }
    let cancelled = false;
    setRecord(null);
    setShowAllQuoted(false);
    setShowAllBaseline(false);
    setShowAllInferred(false);

    if (!pmid) return;
    loadPaperBackfillForPmid(pmid).then(rec => {
      if (!cancelled) setRecord(rec);
    });
    return () => {
      cancelled = true;
    };
  }, [pmid, initialRecord]);

  if (!record || (record.quoted.length === 0 && record.inferred.length === 0)) return null;

  const source = paperSourceUrl(record.pmid, record.pmcid);
  const subjectLabel = paperTitle || `PMID ${record.pmid}`;
  const subjectId = entityId || `pmid:${record.pmid}`;

  const quotedFields: CompactBackfillEntry[] = [];
  const baselineRows: CompactBackfillEntry[] = [];
  for (const entry of record.quoted) {
    if (entry.t === "b") baselineRows.push(entry);
    else quotedFields.push(entry);
  }

  const groupedQuoted = groupDuplicateEntries(quotedFields, record.quotes);
  const groupedInferred = groupDuplicateEntries(record.inferred, record.quotes);

  const visibleQuoted = showAllQuoted ? groupedQuoted : groupedQuoted.slice(0, INITIAL_VISIBLE_ROWS);
  const visibleBaseline = showAllBaseline ? baselineRows : baselineRows.slice(0, INITIAL_VISIBLE_ROWS);
  const visibleInferred = showAllInferred ? groupedInferred : groupedInferred.slice(0, INITIAL_VISIBLE_ROWS);

  return (
    <section className="section-block p2-section" data-testid="paper-backfill">
      <div className="section-label">
        Extracted paper details ({record.quoted.length} quoted
        {record.inferred.length > 0 ? ` · ${record.inferred.length} inferred preview` : ""})
      </div>

      {quotedFields.length > 0 && (
        <div className="p2-subsection" data-testid="paper-backfill-quoted">
          <p className="u-card-meta">
            Structured analysis and subgroup fields extracted verbatim from{" "}
            <a href={source.url} target="_blank" rel="noreferrer" className="u-link">
              {source.label} <ArrowUpRight size={12} />
            </a>
            .
            {quotedFields.some(e => e.a !== 1) && (
              <>
                {" "}
                Entries without <strong>Audited</strong> are display-only quoted extractions and have not yet passed
                independent full-text audit.
              </>
            )}
          </p>
          <ul className="p2-entry-list">
            {visibleQuoted.map(({ entry, formatted, quote, count: groupCount }, idx) => {
              const isAudited = entry.a === 1;
              const tier = isAudited ? PAPER_BACKFILL_AUDITED_TIER : PAPER_BACKFILL_QUOTED_TIER;
              const path = entry.id ? `${entry.f}@${entry.id}` : entry.f;
              const feedbackDraft = buildPrototypeFeedbackDraft({
                category: "Paper backfill",
                subjectLabel,
                subjectId,
                path,
                tier,
                pmid: record.pmid,
                value: formatted,
                quote,
              });
              return (
                <li
                  key={`${path}-${idx}`}
                  className="p2-entry-item"
                  data-testid="paper-backfill-quoted-item"
                  data-trust={isAudited ? "checked" : "quoted"}
                >
                  <div className="ts-held-item-top">
                    <strong>{backfillFieldLabel(entry.f)}</strong>
                    <span className="p2-entry-val">{formatted}</span>
                    {groupCount > 1 && (
                      <span className="v3-chip is-plain">
                        {groupCount} {entry.t === "s" ? "subgroups" : "analyses"}
                      </span>
                    )}
                    {isAudited && (
                      <span className="v3-chip is-decided" title="Checked: passed independent full-text audit">
                        {PAPER_BACKFILL_AUDITED_TIER}
                      </span>
                    )}
                    <span
                      className={"v3-chip " + (isAudited ? "is-plain" : "is-proposed")}
                      title={
                        isAudited
                          ? "Supported by verbatim quote from the paper"
                          : "Quoted from paper (display-only): verbatim quote found, not yet full-text audited"
                      }
                    >
                      {PAPER_BACKFILL_QUOTED_TIER}
                    </span>
                    <button
                      type="button"
                      className="ts-feedback-link"
                      data-feedback-trigger="paper-backfill-quoted"
                      onClick={() => openFeedback(feedbackDraft)}
                    >
                      Feedback
                    </button>
                  </div>
                  {quote && (
                    <div className="v3-family p2-quote-line">
                      “{quote}”{" "}
                      <a href={source.url} target="_blank" rel="noreferrer" className="u-link">
                        {source.label}
                      </a>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {groupedQuoted.length > INITIAL_VISIBLE_ROWS && (
            <button
              type="button"
              className="p2-more-btn"
              onClick={() => setShowAllQuoted(v => !v)}
            >
              {showAllQuoted
                ? "Show fewer quoted fields"
                : `Show all ${groupedQuoted.length} quoted fields`}
            </button>
          )}
        </div>
      )}

      {baselineRows.length > 0 && (() => {
        const allBaselineAudited = baselineRows.every(r => r.a === 1);
        return (
        <div className="p2-subsection" data-testid="paper-backfill-baseline">
          <div className="p2-subhead">
            <span>Baseline arm table ({baselineRows.length} quoted entries)</span>
            {allBaselineAudited && (
              <span className="v3-chip is-decided" title="Checked: all baseline rows passed independent full-text audit">
                {PAPER_BACKFILL_AUDITED_TIER}
              </span>
            )}
            <span
              className={"v3-chip " + (allBaselineAudited ? "is-plain" : "is-proposed")}
              title={
                allBaselineAudited
                  ? "Supported by verbatim quote from the paper"
                  : "Verbatim quote found; includes rows not yet full-text audited"
              }
            >
              {PAPER_BACKFILL_QUOTED_TIER}
            </span>
          </div>
          <div className="safety-scroll">
            <table className="safety-table">
              <thead>
                <tr>
                  <th scope="col">Variable</th>
                  <th scope="col">Arm</th>
                  <th scope="col">Value</th>
                  <th scope="col">Trust</th>
                  <th scope="col">Source</th>
                  <th scope="col">Feedback</th>
                </tr>
              </thead>
              <tbody>
                {visibleBaseline.map((entry, idx) => {
                  const formatted = formatBackfillValue("baseline", entry.v);
                  const quote = record.quotes[entry.q] ?? "";
                  const varLabel = entry.lvl && entry.var ? `${entry.var}: ${entry.lvl}` : entry.var || "Baseline";
                  const isAudited = entry.a === 1;
                  const tier = isAudited ? PAPER_BACKFILL_AUDITED_TIER : PAPER_BACKFILL_QUOTED_TIER;
                  const feedbackDraft = buildPrototypeFeedbackDraft({
                    category: "Paper backfill",
                    subjectLabel,
                    subjectId,
                    path: `baseline:${varLabel}:${entry.arm || "arm"}`,
                    tier,
                    pmid: record.pmid,
                    value: formatted,
                    quote,
                  });
                  return (
                    <tr key={`${varLabel}-${entry.arm ?? ""}-${idx}`} data-trust={isAudited ? "checked" : "quoted"}>
                      <td>
                        <strong>{varLabel}</strong>
                        {entry.tbl && <span className="v3-family"> · {entry.tbl}</span>}
                      </td>
                      <td>{entry.arm || "—"}</td>
                      <td>{formatted}</td>
                      <td>
                        <span
                          className={"v3-chip " + (isAudited ? "is-decided" : "is-proposed")}
                          title={
                            isAudited
                              ? "Checked: passed independent full-text audit"
                              : "Quoted: verbatim quote found, not yet full-text audited"
                          }
                        >
                          {isAudited ? "checked" : "quoted"}
                        </span>
                      </td>
                      <td>
                        <a href={source.url} target="_blank" rel="noreferrer" className="u-link">
                          {source.label}
                        </a>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="ts-feedback-link"
                          data-feedback-trigger="paper-backfill-baseline"
                          onClick={() => openFeedback(feedbackDraft)}
                        >
                          Feedback
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {baselineRows.length > INITIAL_VISIBLE_ROWS && (
            <button
              type="button"
              className="p2-more-btn"
              onClick={() => setShowAllBaseline(v => !v)}
            >
              {showAllBaseline
                ? "Show fewer baseline rows"
                : `Show all ${baselineRows.length} baseline rows`}
            </button>
          )}
        </div>
        );
      })()}

      {record.inferred.length > 0 && (
        <details className="fold p2-inferred-fold" data-testid="paper-backfill-inferred">
          <summary>
            <span>
              Inferred paper values ({record.inferred.length}) —{" "}
              <span className="ts-badge is-preview p2-tier-badge">{PAPER_BACKFILL_INFERRED_TIER}</span>
            </span>
            <ChevronDown size={14} />
          </summary>
          <div className="fold-body">
            <div className="ts-held-disclaimer" role="note">
              <strong>Display &amp; feedback only — never feeds reasoning or Lean:</strong> These values were inferred
              from paper context without a verbatim statement of the exact field. They are excluded from clinical
              reasoning, Lean proofs, claim verdicts, and eligibility filters.
            </div>
            <ul className="ts-held-list">
              {visibleInferred.map(({ entry, formatted, quote, count: groupCount }, idx) => {
                const path = entry.id ? `inferred:${entry.f}@${entry.id}` : `inferred:${entry.f}`;
                const feedbackDraft = buildPrototypeFeedbackDraft({
                  category: "Paper backfill",
                  subjectLabel,
                  subjectId,
                  path,
                  tier: PAPER_BACKFILL_INFERRED_TIER,
                  pmid: record.pmid,
                  value: formatted,
                  quote,
                });
                return (
                  <li key={`${path}-${idx}`} className="ts-held-item" data-testid="paper-backfill-inferred-item" data-trust="inferred">
                    <div className="ts-held-item-top">
                      <strong>{backfillFieldLabel(entry.f)}</strong>
                      <span className="p2-entry-val">{formatted}</span>
                      {groupCount > 1 && (
                        <span className="v3-chip is-plain">
                          {groupCount} {entry.t === "s" ? "subgroups" : "analyses"}
                        </span>
                      )}
                      <span
                        className="ts-badge is-preview p2-tier-badge"
                        title="Inferred without verbatim quote; never feeds reasoning or Lean"
                      >
                        {PAPER_BACKFILL_INFERRED_TIER}
                      </span>
                      <button
                        type="button"
                        className="ts-feedback-link"
                        data-feedback-trigger="paper-backfill-inferred"
                        onClick={() => openFeedback(feedbackDraft)}
                      >
                        Feedback
                      </button>
                    </div>
                    {quote && (
                      <div className="v3-family p2-quote-line">
                        Context: “{quote}”{" "}
                        <a href={source.url} target="_blank" rel="noreferrer" className="u-link">
                          {source.label}
                        </a>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            {groupedInferred.length > INITIAL_VISIBLE_ROWS && (
              <button
                type="button"
                className="p2-more-btn"
                onClick={() => setShowAllInferred(v => !v)}
              >
                {showAllInferred
                  ? "Show fewer inferred values"
                  : `Show all ${groupedInferred.length} inferred values`}
              </button>
            )}
          </div>
        </details>
      )}
    </section>
  );
}
