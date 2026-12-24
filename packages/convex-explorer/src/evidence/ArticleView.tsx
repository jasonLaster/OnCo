import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useAction } from "convex/react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { api, type Article, type ArticleTable } from "../api";
import type { Annotation } from "../annotations";
import { matchPassage, type Match } from "../passageMatch";
import { label, text } from "../format";
import { isDisplayOnlyTrust, parseTrustTier, TRUST_META } from "./trust";
import { TrustPill } from "./TrustLegend";

const cache = new Map<string, Promise<Article | null>>();

function TableBlock({
  table,
  match,
  conflict,
}: {
  table: ArticleTable;
  match: Match | null;
  conflict: boolean;
}) {
  const mine = match?.block === table.id;
  const hits = mine ? (match.rows ?? (match.row != null ? [match.row] : [])) : [];
  return (
    <figure id={table.id} className="article-table-wrap">
      {(table.label || table.caption) && (
        <figcaption style={{ padding: "10px 12px", fontSize: 13, color: "var(--dim)" }}>
          <strong>{table.label}</strong> {table.caption}
        </figcaption>
      )}
      {table.rows.length > 0 ? (
        <table className="article-table">
          <thead>
            {table.headers.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <th key={j} {...table.spans?.[`h${i}-${j}`]}>
                    {cell}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.rows.map((row, i) => {
              const hit = hits.includes(i);
              return (
                <tr key={i} className={hit ? "is-hit" + (conflict ? " is-conflict" : "") : undefined}>
                  {row.map((cell, j) => (
                    <td key={j} {...table.spans?.[`r${i}-${j}`]}>
                      {cell}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p className="note" style={{ padding: "0 12px 12px" }}>
          No searchable rows in this table.
        </p>
      )}
    </figure>
  );
}

export function ArticleContent({
  article,
  active,
  annotations,
  onSelectAnnotation,
  onRetry,
}: {
  article: Article | null | undefined | "failed";
  active: Annotation;
  annotations: Annotation[];
  onSelectAnnotation: (next: Annotation) => void;
  onRetry: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const loaded = article && article !== "failed" ? article : null;
  const match = useMemo(() => (loaded ? matchPassage(loaded, active.source) : null), [loaded, active.source]);

  useEffect(() => {
    const el = container.current?.querySelector(".article-highlight, .article-table tr.is-hit");
    if (el) {
      el.scrollIntoView({
        block: "center",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    }
  }, [loaded, active.passage, match?.block, match?.row]);

  const idx = annotations.indexOf(active);
  const step = (delta: number) => {
    if (annotations.length < 2) return;
    onSelectAnnotation(annotations[(idx + delta + annotations.length) % annotations.length]!);
  };

  const sourceHref = text(active.source.url);
  const locationLabel = [text(active.source.section) && label(text(active.source.section)), text(active.source.location)]
    .filter(Boolean)
    .join(" · ");
  const activeTrust = parseTrustTier(active.item.body?.trust);
  const activeTrustMeta = isDisplayOnlyTrust(activeTrust) ? TRUST_META[activeTrust] : null;

  function renderParagraph(p: { id: string; text: string }) {
    if (p.id !== match?.block) return <p key={p.id}>{p.text}</p>;
    return (
      <p key={p.id}>
        {p.text.slice(0, match.start)}
        <mark className={"article-highlight" + (active.conflict ? " is-conflict" : "")}>
          {p.text.slice(match.start, match.end)}
        </mark>
        {p.text.slice(match.end)}
      </p>
    );
  }

  return (
    <div className="article-view" ref={container}>
      <div className="article-bar">
        <span>
          {article === undefined
            ? "Loading source article…"
            : article === "failed"
              ? "Couldn’t load full article"
              : match
                ? `${match.approximate ? "Closest match" : "Matched"} in ${match.location}`
                : "Showing verbatim cited passage"}
        </span>
        {annotations.length > 1 && (
          <div className="stepper">
            <button type="button" aria-label="Previous passage" onClick={() => step(-1)}>
              <ChevronLeft size={14} />
            </button>
            <span>
              Passage {idx + 1} of {annotations.length}
            </span>
            <button type="button" aria-label="Next passage" onClick={() => step(1)}>
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>

      <div className={"quote-block" + (active.conflict ? " is-conflict" : "")}>
        <blockquote>{text(active.source.text) || "No verbatim passage recorded."}</blockquote>
        <div className="quote-foot">
          <span>
            {active.conflict ? "Conflicting passage" : "Cited passage"}
            {locationLabel ? ` · ${locationLabel}` : ""}
            {activeTrustMeta && activeTrust && (
              <>
                {" "}
                <TrustPill
                  tier={activeTrust}
                  className={"v3-chip is-" + activeTrustMeta.chipTone}
                  testId="article-trust-badge"
                  title={activeTrustMeta.title}
                />
              </>
            )}
          </span>
          {/^https?:\/\//i.test(sourceHref) && (
            <a href={sourceHref} target="_blank" rel="noreferrer">
              Original source <ArrowUpRight size={13} />
            </a>
          )}
        </div>
      </div>

      {article === "failed" && (
        <p className="note">
          Full text could not be fetched from Europe PMC.{" "}
          <button type="button" className="text-action" onClick={onRetry}>
            Try again
          </button>
        </p>
      )}

      {loaded && (
        <>
          <div className="article-meta">
            <h3>{loaded.title || active.item.paperTitle || "Source article"}</h3>
            <p>
              {[loaded.journal, loaded.year, loaded.pmid && `PMID ${loaded.pmid}`, loaded.pmcid]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <div className="ext-links" style={{ marginTop: 10, paddingTop: 10 }}>
              {loaded.externalUrls.pubmed && (
                <a href={loaded.externalUrls.pubmed} target="_blank" rel="noreferrer">
                  PubMed <ArrowUpRight size={13} />
                </a>
              )}
              {loaded.externalUrls.pmc && (
                <a href={loaded.externalUrls.pmc} target="_blank" rel="noreferrer">
                  Europe PMC <ArrowUpRight size={13} />
                </a>
              )}
              {loaded.externalUrls.doi && (
                <a href={loaded.externalUrls.doi} target="_blank" rel="noreferrer">
                  DOI <ArrowUpRight size={13} />
                </a>
              )}
            </div>
          </div>

          <div className="article-body">
            {loaded.abstract.length > 0 && (
              <section>
                <h4>Abstract</h4>
                {loaded.abstract.map(p => (
                  <Fragment key={p.id}>
                    {p.heading && <p style={{ fontWeight: 600 }}>{p.heading}</p>}
                    {renderParagraph(p)}
                  </Fragment>
                ))}
              </section>
            )}
            {loaded.sections.map(sec => (
              <section key={sec.id}>
                {sec.heading && <h4>{sec.heading}</h4>}
                {sec.blocks.map(block =>
                  block.type === "table" ? (
                    <TableBlock key={block.id} table={block} match={match} conflict={active.conflict} />
                  ) : (
                    renderParagraph(block)
                  ),
                )}
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function ArticleView({
  active,
  annotations,
  onSelectAnnotation,
}: {
  active: Annotation;
  annotations: Annotation[];
  onSelectAnnotation: (next: Annotation) => void;
}) {
  const fetchArticle = useAction(api.getArticle);
  const [attempt, setAttempt] = useState(0);
  const [article, setArticle] = useState<Article | null | undefined | "failed">(undefined);

  const pmid = /^\d+$/.test(active.article) ? active.article : active.item.pmid || undefined;
  const pmcid = active.pmcid || (/^PMC\d+$/i.test(active.article) ? active.article : undefined);
  const url = text(active.source.url) || undefined;
  const key = pmid || pmcid || url || "";
  const canFetch = Boolean(
    active.article !== "quote" &&
      (pmid || pmcid || (url && /europepmc|ncbi\.nlm\.nih\.gov\/pmc|pubmed/i.test(url))),
  );

  useEffect(() => {
    if (!canFetch || !key) {
      setArticle(null);
      return;
    }
    let live = true;
    setArticle(undefined);
    const cacheKey = `${key}#${attempt}`;
    const req = cache.get(cacheKey) ?? fetchArticle({ pmid, pmcid, url });
    cache.set(cacheKey, req);
    if (cache.size > 24) cache.delete(cache.keys().next().value!);
    req.then(
      res => {
        if (live) setArticle(res);
      },
      () => {
        cache.delete(cacheKey);
        if (live) setArticle("failed");
      },
    );
    return () => {
      live = false;
    };
  }, [fetchArticle, canFetch, key, pmid, pmcid, url, attempt]);

  return (
    <ArticleContent
      article={article}
      active={active}
      annotations={annotations}
      onSelectAnnotation={onSelectAnnotation}
      onRetry={() => setAttempt(a => a + 1)}
    />
  );
}
