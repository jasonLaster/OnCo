import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAction } from "convex/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { api, type Article, type ArticleTable } from "./api";
import { closedReader, openAnnotation, type Annotation } from "./annotations";
import { formatPaperResultEstimate, label, object, text } from "./format";
import { mergeNotes } from "./claimView";
import { matchPassage, type Match } from "./passageMatch";
import { buildHash, setParams } from "./router";
import { parseTrustLabel } from "./evidence/trust";
import { TrustPill } from "./evidence/TrustLegend";

const where = (match: Match) =>
  (match.approximate ? "Possible match in " : "Matched in ") +
  match.location +
  (match.rows && match.rows.length > 1 ? " · " + match.rows.length + " rows" : "");

/**
 * The note beside a highlighted passage. The claim card already carries the study, population and full notes, so
 * this keeps to where the passage is, what it shows, the notes that qualify it and the way to its counterpart.
 */
function Callout({
  active,
  match,
  counterpart,
}: {
  active: Annotation;
  match: Match | null;
  counterpart?: Annotation;
}) {
  const { item, claim, source, conflict } = active;
  const trustTier = parseTrustLabel(item.body?.trust);
  const estimate = item.body && formatPaperResultEstimate(item.body);
  const note = text(object(item.body?.sourceConflict).note);
  const href = text(source.url);
  const notes = mergeNotes(Object.entries(item.applicability ?? {}));
  return (
    <aside className="article-note" aria-label="OnCo evidence">
      <div className="line">
        <span className="badge">{label(claim.claimKind)}</span>
        {trustTier && <TrustPill tier={trustTier} testId="article-pane-trust-badge" />}
        {!conflict && item.direction && (
          <span className={"badge " + (item.direction === "disputes" ? "badge-conflict" : "badge-sage")}>
            {label(item.direction)}
          </span>
        )}
        {claim.openDefeatersCount > 0 && (
          <span className="badge badge-conflict">
            {claim.openDefeatersCount} open {claim.openDefeatersCount === 1 ? "defeater" : "defeaters"}
          </span>
        )}
        <span className="meta">{match ? where(match) : text(source.location) || label(text(source.section))}</span>
      </div>
      <p>
        <a className="claim-link" href={buildHash("claims", "", { claimKey: claim.key })} title={claim.statement}>
          {claim.statement}
        </a>
      </p>
      {estimate && (
        <p className="estimate-callout">
          {conflict && "Kept estimate · "}
          {estimate}
        </p>
      )}
      {(!match || match.approximate) && (
        <>
          <strong>{conflict ? "Conflicting source" : "OnCo source quote"}</strong>
          <blockquote>{text(source.text) || "No verbatim passage recorded."}</blockquote>
          {/^https?:\/\//i.test(href) && (
            <a href={href} target="_blank" rel="noreferrer">
              Original source ↗
            </a>
          )}
        </>
      )}
      {notes.map(n => (
        <p key={n.labels.join("|")}>
          <strong>{n.labels.join(" · ")}</strong> · {n.text}
        </p>
      ))}
      {(item.hasConflict || note || counterpart) && (
        <div className="note-block is-conflict">
          <strong className="note-label">{conflict ? "Conflicting passage" : "Source conflict"}</strong>
          {note && <p>{note}</p>}
          {counterpart && (
            <button className="btn-secondary btn-sm" onClick={() => openAnnotation(counterpart)}>
              {conflict ? "Jump to kept passage" : "Jump to conflicting passage"}
            </button>
          )}
        </div>
      )}
    </aside>
  );
}

function Table({
  table,
  match,
  note,
  conflict,
}: {
  table: ArticleTable;
  match: Match | null;
  note: React.ReactNode;
  conflict?: boolean;
}) {
  const { headers, rows, label, caption, foot, spans } = table;
  // Repeat the actual column headings at distant hits so the reader can
  // check which arm each number belongs to without losing their place.
  const headerRows = headers.map((row, i) => (
    <tr key={i}>
      {row.map((cell, j) => (
        <th key={j} {...spans?.["h" + i + "-" + j]}>
          {cell}
        </th>
      ))}
    </tr>
  ));
  const hasRowGroups = Object.entries(spans ?? {}).some(([key, span]) => key.startsWith("r") && span.rowSpan > 1);
  return (
    <figure id={table.id} className="article-table">
      <figcaption>
        <strong>{label}</strong> {caption}
      </figcaption>
      {rows.length ? (
        <div className="table-scroll" tabIndex={0} role="region" aria-label={label || "Article table"}>
          <table>
            <thead>{headerRows}</thead>
            <tbody>
              {rows.map((row, i) => {
                const mine = match?.block === table.id;
                const hits = mine ? (match.rows ?? (match.row != null ? [match.row] : [])) : [];
                const hit = hits.includes(i);
                const focus = hit && hits.length > 1 && match?.row === i;
                // A multi-row passage keeps its rows together and puts the note after the last of them.
                const last = hit && i === hits[hits.length - 1];
                return (
                  <Fragment key={i}>
                    {hit && i === hits[0] && i > 6 && !hasRowGroups && headerRows}
                    <tr
                      className={
                        hit
                          ? "article-row-highlight" + (focus ? " is-focus" : "") + (conflict ? " is-conflict" : "")
                          : undefined
                      }
                    >
                      {row.map((cell, j) => (
                        <td key={j} {...spans?.["r" + i + "-" + j]}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                    {last && !hasRowGroups && (
                      <tr className="article-row-note">
                        <td colSpan={row.reduce((n, _, j) => n + (spans?.["r" + i + "-" + j]?.colSpan ?? 1), 0)}>
                          {note}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="meta">No searchable rows. See the original article for this table.</p>
      )}
      {hasRowGroups && match?.block === table.id && note}
      {foot && <p className="meta">{foot}</p>}
    </figure>
  );
}

function scrollToReaderElement(element?: Element | null) {
  // Contain the scroll within the paper so the left-hand claim stays in place.
  const options = {
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    block: "center",
    container: "nearest",
  } as const;
  // A wide table has an extra horizontal scroll container. Center its
  // row in the vertical reader independently without moving the whole page.
  const reader = element?.closest(".article-scroll");
  if (element && reader && element.closest(".table-scroll")) {
    const box = element.getBoundingClientRect();
    reader.scrollTo({
      behavior: options.behavior,
      top:
        reader.scrollTop + box.top - reader.getBoundingClientRect().top - (reader.clientHeight - box.height) / 2,
    });
  } else element?.scrollIntoView(options);
}

export function ArticleReader({
  article,
  active,
  annotations,
  retry,
}: {
  article: Article | null | undefined;
  active: Annotation;
  annotations: Annotation[];
  retry: () => void;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  const match = useMemo(() => (article ? matchPassage(article, active.source) : null), [article, active.source]);
  const index = annotations.indexOf(active);
  const step = (by: number) =>
    openAnnotation(annotations[(index + by + annotations.length) % annotations.length]!);
  const counterpart = annotations.find(a => a.item === active.item && a.conflict !== active.conflict);
  const note = <Callout active={active} match={match} counterpart={counterpart} />;
  const table = article?.sections.flatMap(s => s.blocks).find(b => b.type === "table");
  const toc = [
    { id: article?.abstract.length ? "abstract" : "", title: "Abstract" },
    ...["Methods", "Results", "Discussion"].map(title => ({
      title,
      id: article?.sections.find(s => s.heading.toLowerCase().includes(title.toLowerCase()))?.id,
    })),
    { id: table?.id, title: "Tables" },
  ];
  const status =
    article === undefined
      ? "Looking up article…"
      : !match
        ? "Passage shown in pinned quote card"
        : (match.approximate ? "Possible match in " : "Matched in ") +
          (match.location === "Abstract" ? "abstract" : "full text · " + match.location) +
          (match.rows && match.rows.length > 1 ? " · " + match.rows.length + " rows" : "");

  function jump() {
    scrollToReaderElement(
      scroll.current?.querySelector(".article-row-highlight.is-focus") ??
        scroll.current?.querySelector(".article-highlight, .article-row-highlight, .pinned-quote"),
    );
  }
  useEffect(() => {
    if (match) jump();
    else scroll.current?.scrollTo({ top: 0 });
    window.addEventListener("onco:revisit-passage", jump);
    return () => window.removeEventListener("onco:revisit-passage", jump);
  }, [article, active.passage, active.claim.key, match?.block, match?.row, match?.rows?.length]);

  function paragraph(p: { id: string; text: string }) {
    if (p.id !== match?.block) return <p>{p.text}</p>;
    return (
      <>
        <p>
          {p.text.slice(0, match.start)}
          <mark className={"article-highlight" + (active.conflict ? " is-conflict" : "")}>{p.text.slice(match.start, match.end)}</mark>
          {p.text.slice(match.end)}
        </p>
        {note}
      </>
    );
  }
  return (
    <>
      <div className="article-tools">
        <div className="spread">
          <strong className="reader-kicker">Annotated article reader</strong>
          <div className="line">
            <button className="btn-close-reader" aria-label="Previous annotation" disabled={annotations.length < 2} onClick={() => step(-1)}>
              <ChevronLeft size={16} />
            </button>
            <span className="meta">
              {index + 1} of {annotations.length}
            </span>
            <button className="btn-close-reader" aria-label="Next annotation" disabled={annotations.length < 2} onClick={() => step(1)}>
              <ChevronRight size={16} />
            </button>
            <button className="btn-close-reader" aria-label="Close article" onClick={() => setParams(closedReader)}>
              <X size={16} />
            </button>
          </div>
        </div>
        <div aria-live="polite">
          <button className="text article-status" onClick={jump}>
            {status}
          </button>
        </div>
        {article && (
          <div className="line article-toc">
            {toc.map(
              ({ id, title }) =>
                id && (
                  <button
                    className="subtle"
                    key={id}
                    onClick={() =>
                      scrollToReaderElement(
                        scroll.current?.querySelector("#" + id + (title === "Tables" ? " figcaption" : "")),
                      )
                    }
                  >
                    {title}
                  </button>
                ),
            )}
            {article.pdfUrl && (
              <a href={article.pdfUrl} target="_blank" rel="noreferrer">
                PDF
                {article.pdfBytes
                  ? ` (${
                      article.pdfBytes >= 1_048_576
                        ? (article.pdfBytes / 1_048_576).toFixed(1) + " MB"
                        : Math.max(1, Math.round(article.pdfBytes / 1024)) + " KB"
                    })`
                  : ""}{" "}
                ↗
              </a>
            )}
            {Object.entries(article.externalUrls).map(([key, url]) => (
              <a href={url} key={key} target="_blank" rel="noreferrer">
                {key === "pubmed" ? "PubMed" : key.toUpperCase()} ↗
              </a>
            ))}
          </div>
        )}
      </div>
      <div ref={scroll} className="article-scroll" tabIndex={0}>
        {!match && <div className="pinned-quote">{note}</div>}
        {article === null && (
          <p className="warn">
            {active.article === "quote" ? (
              "No PubMed or PMC identifier recorded."
            ) : (
              <>
                Europe PMC could not load this paper.{" "}
                <button className="subtle" onClick={retry}>
                  Retry
                </button>
              </>
            )}
          </p>
        )}
        {article && (
          <>
            <div className="meta">
              {[article.journal, article.year, article.pmid && "PMID " + article.pmid].filter(Boolean).join(" · ")}
            </div>
            <h2>{article.title || active.item.paperTitle}</h2>
            <p className="meta">{article.authors}</p>
            {article.sourceKind !== "pmc-fulltext" && (
              <p className="warn">
                {article.abstract.length
                  ? "Abstract only. Full text was unavailable from Europe PMC."
                  : "Only citation details are available from Europe PMC."}
                {article.pmcid && article.isOpenAccess && (
                  <button className="subtle" onClick={retry}>
                    Retry full text
                  </button>
                )}
              </p>
            )}
            {article.truncated && (
              <p className="warn">
                Some blocks were omitted for size. See the original article for the complete text.
              </p>
            )}
            {article.abstract.length > 0 && (
              <section>
                <h3 id="abstract">Abstract</h3>
                {article.abstract.map(p => (
                  <div key={p.id}>
                    {p.heading && <strong>{p.heading}</strong>}
                    {paragraph(p)}
                  </div>
                ))}
              </section>
            )}
            {article.sections.map(s => (
              <section key={s.id}>
                {s.level > 1 ? <h4 id={s.id}>{s.heading}</h4> : <h3 id={s.id}>{s.heading}</h3>}
                {s.blocks.map(b =>
                  b.type === "paragraph" ? (
                    <div key={b.id}>{paragraph(b)}</div>
                  ) : (
                    <Table key={b.id} table={b} match={match} note={note} conflict={active.conflict} />
                  ),
                )}
              </section>
            ))}
          </>
        )}
      </div>
    </>
  );
}

export function ArticlePane({ active, annotations }: { active: Annotation; annotations: Annotation[] }) {
  const getArticle = useAction(api.getArticle);
  const [article, setArticle] = useState<Article | null>();
  const [attempt, setAttempt] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const [mobile, setMobile] = useState(() => matchMedia("(max-width: 960px)").matches);
  const id = active.article;
  const pmcid = annotations.find(a => a.article === id && a.pmcid)?.pmcid;
  useEffect(() => {
    let current = true;
    if (id === "quote") {
      setArticle(null);
      return;
    }
    setArticle(undefined);
    getArticle(id.startsWith("PMC") ? { pmcid: id } : { pmid: id, pmcid })
      .catch(() => null)
      .then(result => {
        if (current) setArticle(result);
      });
    return () => {
      current = false;
    };
  }, [getArticle, id, attempt, pmcid]);

  useLayoutEffect(() => {
    const media = matchMedia("(max-width: 960px)");
    const resize = () => setMobile(media.matches);
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) setParams(closedReader);
    }
    const sheet = dialog.current;
    sheet?.showModal();
    media.addEventListener("change", resize);
    window.addEventListener("keydown", escape);
    return () => {
      sheet?.close();
      media.removeEventListener("change", resize);
      window.removeEventListener("keydown", escape);
    };
  }, [mobile]);

  const reader = (
    <ArticleReader
      article={article}
      active={active}
      annotations={annotations}
      retry={() => setAttempt(n => n + 1)}
    />
  );
  return mobile ? (
    <dialog
      ref={dialog}
      className="article-pane"
      aria-label="Annotated article"
      onCancel={() => setParams(closedReader)}
      onClick={e => {
        if (e.target === e.currentTarget && e.clientX < e.currentTarget.getBoundingClientRect().left)
          setParams(closedReader);
      }}
    >
      {reader}
    </dialog>
  ) : (
    <aside className="panel article-pane" aria-label="Annotated article">
      {reader}
    </aside>
  );
}
