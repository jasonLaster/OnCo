import { useState } from "react";
import { useQuery } from "convex/react";
import { ArrowUpRight, BookOpen, Search, X } from "lucide-react";
import { api, type EntityDetail, type Fields, type HeadRow } from "../api";
import { classifyConflict, diffTokens } from "../conflict";
import { estimateParts, label, object, text } from "../format";
import { extractSubgroup } from "./model";
import { ResultFacetStrip } from "./V3Facets";
import { DiffText, SafetyTableBlock } from "./Inspector";
import { ArticleView } from "./ArticleView";
import type { Annotation } from "../annotations";
import { safeExternalHref } from "./entityModel";
import { useSsrFallback } from "./ssr";
import { isDisplayOnlyTrust, parseTrustTier, TRUST_META } from "./trust";
import { TrustLegendButton, TrustPill } from "./TrustLegend";

function resultTrustTier(body: Fields | null | undefined) {
  return parseTrustTier(body?.trust);
}

function isQuotedResult(body: Fields | null | undefined): boolean {
  return resultTrustTier(body) === "quoted";
}

function PaperResultEditorialCard({
  row,
  onOpenSource,
}: {
  row: HeadRow;
  onOpenSource?: (row: HeadRow, conflict: boolean) => void;
}) {
  const body = row.body;
  if (!body) return null;

  const trustTier = resultTrustTier(body);
  const displayOnly = isDisplayOnlyTrust(trustTier);
  const trustMeta = displayOnly ? TRUST_META[trustTier] : null;
  const evSource = object(body.source);
  const evConflict = object(body.sourceConflict);
  const conflictNote = text(evConflict.note);
  const conflictText = text(evConflict.text);
  const hasConflict = Boolean(conflictNote || conflictText);
  const keptText = text(evSource.text);
  const sourceUrl = safeExternalHref(text(evSource.url));
  const cite = [text(evSource.section) && label(text(evSource.section)), text(evSource.location)]
    .filter(Boolean)
    .join(" · ");
  const subgroup = extractSubgroup(body);
  const isSafetyTable = body.kind === "adverse-event-table";
  const parts = isSafetyTable ? null : estimateParts(body);
  const what = parts
    ? subgroup
      ? parts.label.filter(p => !p.startsWith("Subgroup: "))
      : parts.label
    : [];
  const subParts = parts ? [...parts.details, text(body.population)].filter(Boolean) : [];
  const conflictMeta = hasConflict ? classifyConflict(keptText, conflictText, conflictNote) : null;
  const diff = hasConflict && keptText && conflictText ? diffTokens(keptText, conflictText) : null;

  return (
    <article
      className={"entity-result-card" + (displayOnly ? " is-quoted" : "")}
      data-trust={trustTier ?? "checked"}
    >
      {trustMeta && trustTier && (
        <div
          className="quoted-result-strip"
          data-testid={trustTier === "quoted" ? "quoted-result-badge" : "result-trust-badge"}
        >
          <TrustPill
            tier={trustTier}
            className="sg-flag is-warn quoted-result-badge"
            title={trustMeta.title}
          />
          <span className="quoted-result-note">{trustMeta.displayOnlyNote}</span>
          <TrustLegendButton tier={trustTier} compact />
        </div>
      )}
      {isSafetyTable ? (
        <SafetyTableBlock body={body} />
      ) : (
        <div className={"estimate-box" + (hasConflict ? " is-disputes" : "")}>
          {what.length > 0 && <div className="estimate-kicker">{what.join(" · ")}</div>}
          <div className="estimate-val">{parts?.value || text(body.endpoint) || row.key}</div>
          {subParts.length > 0 && <div className="estimate-sub">{subParts.join(" · ")}</div>}
          {subgroup && (
            <div className="subgroup-strip">
              <strong>Subgroup: {subgroup.definition}</strong>
              {subgroup.formedAt === "after-randomization" && (
                <span className="sg-flag is-warn">Post-randomization</span>
              )}
              {subgroup.formedAt === "before-randomization" && (
                <span className="sg-flag">Pre-randomization</span>
              )}
              {subgroup.prespecified === true && <span className="sg-flag">Prespecified</span>}
              {subgroup.prespecified === false && (
                <span className="sg-flag is-warn">Exploratory / not prespecified</span>
              )}
            </div>
          )}
          <ResultFacetStrip facets={row.facets} bodyShowsSubgroup={Boolean(subgroup)}
            bodyShowsFormedAt={subgroup?.formedAt === "before-randomization" || subgroup?.formedAt === "after-randomization"}
          />
        </div>
      )}

      {hasConflict ? (
        <div className="conflict-box">
          <div className="conflict-head">
            <span>
              Source conflict{conflictMeta ? ` · ${conflictMeta}` : ""}
            </span>
            {onOpenSource && (
              <button type="button" className="text-action" onClick={() => onOpenSource(row, true)}>
                <BookOpen size={13} /> Compare in article
              </button>
            )}
          </div>
          {conflictNote && <p className="conflict-note">{conflictNote}</p>}
          {(keptText || conflictText) && (
            <div className="conflict-pair">
              <div className="quote-block">
                <blockquote>{diff ? <DiffText tokens={diff.a} /> : keptText || "—"}</blockquote>
                <div className="quote-foot">
                  <span>Kept passage{cite ? ` · ${cite}` : ""}</span>
                </div>
              </div>
              <div className="quote-block is-conflict">
                <blockquote>
                  {diff ? <DiffText tokens={diff.b} conflict /> : conflictText || "—"}
                </blockquote>
                <div className="quote-foot">
                  <span>
                    Conflicting passage
                    {text(evConflict.location) ? ` · ${text(evConflict.location)}` : ""}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : keptText ? (
        <div className="quote-block">
          <blockquote>{keptText}</blockquote>
          <div className="quote-foot">
            <span>{cite || "Verbatim source passage"}</span>
            <div className="quote-actions">
              {onOpenSource && (
                <button type="button" className="text-action" onClick={() => onOpenSource(row, false)}>
                  <BookOpen size={13} /> Locate in source
                </button>
              )}
              {sourceUrl && (
                <a href={sourceUrl} target="_blank" rel="noreferrer">
                  Original <ArrowUpRight size={12} />
                </a>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </article>
  );
}

export function EntityPaperResultsSection({
  data,
  selectedPmid,
  onSelectPmid,
  onOpenSource,
}: {
  data: EntityDetail;
  selectedPmid: string;
  onSelectPmid: (pmid: string) => void;
  onOpenSource?: (row: HeadRow, conflict: boolean) => void;
}) {
  const [q, setQ] = useState("");
  const [onlyConflicts, setOnlyConflicts] = useState(false);

  const activePmid = selectedPmid || (data.entity.kind === "paper" ? data.entity.pmid ?? "" : "");
  const paperArgs = activePmid ? { pmid: activePmid, onlyConflicts, limit: 300 } : ("skip" as const);
  const livePaperQuery = useQuery(api.getPaperResults, paperArgs);
  const livePaper = useSsrFallback(livePaperQuery, "getPaperResults", paperArgs);

  const rows: HeadRow[] | undefined = activePmid ? livePaper?.rows : data.paperResults;
  const term = q.trim().toLowerCase();
  const filtered = rows?.filter(r => {
    if (onlyConflicts && !r.body?.sourceConflict) return false;
    if (!term) return true;
    return JSON.stringify(r.body).toLowerCase().includes(term);
  });

  const quotedCount = filtered?.filter(r => isQuotedResult(r.body)).length ?? 0;

  return (
    <section className="section-block" aria-label="Extracted paper results">
      {quotedCount > 0 && (
        <div className="ts-held-disclaimer quoted-results-disclaimer" role="note" data-testid="quoted-results-disclaimer">
          <strong>
            Quoted results (display-only · {quotedCount} {quotedCount === 1 ? "result" : "results"}).
          </strong>{" "}
          Shown with verbatim source quotes for reader reference only; audit-rejected P1 items have been removed. These
          results do <strong>not</strong> feed evidence grades, clinical verdicts, trial eligibility, or Lean
          certificates.
        </div>
      )}
      <div className="controls">
        <div className="filters">
          <label className="search-wrap">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              aria-label="Filter extracted results"
              placeholder="Filter endpoints, populations, subgroups or quotes…"
              value={q}
              onChange={e => setQ(e.target.value)}
            />
            {q && (
              <button type="button" className="icon-clear" aria-label="Clear filter" onClick={() => setQ("")}>
                <X size={13} />
              </button>
            )}
          </label>

          {data.entity.kind === "trial" && data.linkedPmids.length > 0 && (
            <select
              aria-label="Select linked paper"
              value={selectedPmid}
              onChange={e => onSelectPmid(e.target.value)}
            >
              <option value="">Trial preview ({data.linkedPmids.length} papers)</option>
              {data.linkedPmids.map(p => (
                <option key={p} value={p}>
                  PMID {p}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="tools">
          <label className="toggle-pill">
            <input
              type="checkbox"
              checked={onlyConflicts}
              onChange={e => setOnlyConflicts(e.target.checked)}
            />
            Source conflicts only
          </label>
          <span className="count-readout">
            {filtered
              ? `${filtered.length} ${filtered.length === 1 ? "result" : "results"} shown`
              : "Loading extracted results…"}
          </span>
        </div>
      </div>

      {!filtered ? (
        <div className="loading" role="status">
          Reading extracted results…
        </div>
      ) : !filtered.length ? (
        <div className="empty" role="status">
          No extracted results match these filters.
        </div>
      ) : (
        <div className="entity-results-list">
          {filtered.map(row => (
            <PaperResultEditorialCard key={row.key} row={row} onOpenSource={onOpenSource} />
          ))}
        </div>
      )}
    </section>
  );
}

/** Build a lightweight Annotation adapter so `ArticleView` renders any paper entity + highlighted result passage. */
export function buildEntityAnnotation(
  data: EntityDetail,
  row?: HeadRow | null,
  conflict = false,
): Annotation {
  const body = row?.body ?? null;
  const source: Fields = conflict && body?.sourceConflict ? object(body.sourceConflict) : body ? object(body.source) : {};
  const reading = object(data.payload.reading);
  const pubmedIndex = object(data.payload.pubmedIndex);
  const pmcid = text(reading.pmcid) || text(pubmedIndex.pmcid) || "";
  const pmid = data.entity.pmid || data.linkedPmids[0] || "";
  const articleId = pmid || pmcid || "quote";

  return {
    article: articleId,
    pmcid: pmcid || undefined,
    passage: row ? row.key : data.entity.entityId,
    conflict,
    source,
    item: {
      resultId: row?.key ?? data.entity.entityId,
      key: row?.key ?? data.entity.entityId,
      rev: row?.rev ?? "",
      pmid: pmid || null,
      paperId: data.entity.kind === "paper" ? data.entity.entityId : null,
      paperTitle: data.entity.name,
      paperYear: data.entity.year ?? null,
      hasConflict: conflict,
      body,
    },
    claim: {
      kind: "claim",
      key: data.entity.entityId,
      rev: "",
      body: null,
      sliceId: "",
      claimId: data.entity.entityId,
      statement: data.entity.name,
      claimKind: "entity",
      cancer: "",
      subtypes: [],
      settings: [],
      stages: [],
      rcb: [],
      drugs: [],
      strategies: [],
      targets: [],
      payloads: [],
      endpoint: null,
      signal: "",
      isZeroCount: false,
      hasConflict: conflict,
      inDecision: false,
      decisions: [],
      premises: [],
      evidenceKey: null,
      pmid: pmid || null,
      paperId: data.entity.kind === "paper" ? data.entity.entityId : null,
      paperTitle: data.entity.name,
      paperYear: data.entity.year ?? null,
      openDefeatersCount: 0,
      defeaters: [],
      evidenceItems: [],
    },
  };
}

export function EntitySourceTextTab({
  data,
  focusRow,
  focusConflict,
}: {
  data: EntityDetail;
  focusRow: HeadRow | null;
  focusConflict: boolean;
}) {
  const annotations = data.paperResults
    .filter(r => r.body && text(object(r.body.source).text))
    .slice(0, 40)
    .map(r => buildEntityAnnotation(data, r, false));

  const initial = focusRow
    ? buildEntityAnnotation(data, focusRow, focusConflict)
    : annotations[0] ?? buildEntityAnnotation(data, null, false);

  const [selected, setSelected] = useState<Annotation | null>(null);
  const active = selected ?? initial;

  return (
    <ArticleView
      active={active}
      annotations={annotations.length ? annotations : [active]}
      onSelectAnnotation={setSelected}
    />
  );
}
