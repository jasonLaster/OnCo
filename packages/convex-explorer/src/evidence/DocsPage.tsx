import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ExternalLink,
  FolderOpen,
  Maximize2,
  X,
} from "lucide-react";
import "./docs.css";
import {
  ArchitectureWalkthrough,
  CompilerArchitectureSection,
  KernelArchitectureSection,
} from "./DocsArchitecture";
import {
  DOCS_COMMIT,
  DOCS_MEASURED_AT,
  DOCS_PAGES,
  DOCS_REPO_URL,
  findDocPage,
  type DocPageMeta,
} from "./docsData";
import type { SchemaCatalogSnapshot } from "../api";
import { DOCS_HTML_BY_SLUG, type DocSectionHeading } from "./docsHtml";
import { IngestionBackfillSection } from "./docsBackfill";
import { SchemaDoc } from "./docsSchema";
import {
  SchemaEntitiesDoc,
  SchemaPopulationsDoc,
  SchemaReasoningDoc,
  SchemaResultsDoc,
} from "./docsSchemaSubpages";
import {
  SkillEvalReportDoc,
  SkillIngestDoc,
  SkillMcpDoc,
  SkillsOverviewDoc,
  SkillUseGraphDoc,
} from "./docsSkills";

const SCROLL_SPY_OFFSET = 148;
const ZOOM_LEVELS = ["fit", "100", "150", "200"] as const;
type ZoomLevel = (typeof ZOOM_LEVELS)[number];

interface DiagramModalState {
  title: string;
  lightSrc: string;
  darkSrc: string;
  alt: string;
  width: number;
  height: number;
  legend: { tone: string; label: string }[];
  trigger: HTMLElement | null;
}

function useActiveSection(sections: readonly DocSectionHeading[]) {
  const [active, setActive] = useState<string | null>(sections[0]?.id ?? null);

  useEffect(() => {
    if (sections.length === 0) return;
    let raf = 0;

    const update = () => {
      raf = 0;
      const els = sections
        .map(s => document.getElementById(s.id))
        .filter((el): el is HTMLElement => el !== null);
      if (els.length === 0) return;

      const atBottom =
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24;

      let nextId = els[0]!.id;
      if (atBottom) {
        nextId = els[els.length - 1]!.id;
      } else {
        for (const el of els) {
          if (el.getBoundingClientRect().top <= SCROLL_SPY_OFFSET) nextId = el.id;
          else break;
        }
      }
      setActive(prev => (prev === nextId ? prev : nextId));
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("hashchange", schedule);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
    };
  }, [sections]);

  const current = sections.some(s => s.id === active) ? active : (sections[0]?.id ?? null);
  return [current, setActive] as const;
}

function DiagramModal({
  diagram,
  onClose,
}: {
  diagram: DiagramModalState;
  onClose: () => void;
}) {
  const [zoom, setZoom] = useState<ZoomLevel>("fit");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open && typeof dialog.showModal === "function") {
      dialog.showModal();
    }
    if (stageRef.current) stageRef.current.tabIndex = 0;
    closeRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onCancel = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    const onBackdropClick = (e: MouseEvent) => {
      if (e.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        onClose();
      }
    };

    dialog.addEventListener("cancel", onCancel);
    dialog.addEventListener("click", onBackdropClick);
    return () => {
      dialog.removeEventListener("cancel", onCancel);
      dialog.removeEventListener("click", onBackdropClick);
      if (dialog.open && typeof dialog.close === "function") dialog.close();
      document.body.style.overflow = prevOverflow;
      diagram.trigger?.focus();
    };
  }, [diagram.trigger, onClose]);

  const imgStyle =
    zoom === "fit"
      ? undefined
      : { width: `${Math.round((diagram.width * Number(zoom)) / 100)}px`, maxWidth: "none" };

  return (
    <dialog ref={dialogRef} className="cd-modal" aria-labelledby="cd-modal-title">
      <div className="cd-modal-head">
        <div className="cd-modal-heading">
          <Maximize2 size={15} aria-hidden="true" />
          <h2 id="cd-modal-title">{diagram.title} — full-size diagram</h2>
        </div>
        <div className="cd-modal-controls">
          <div className="cd-modal-zoom" role="group" aria-label="Diagram zoom">
            {ZOOM_LEVELS.map(level => (
              <button
                key={level}
                type="button"
                aria-pressed={zoom === level}
                onClick={() => setZoom(level)}
              >
                {level === "fit" ? "Fit" : `${level}%`}
              </button>
            ))}
          </div>
          <a
            className="cd-modal-raw cd-light"
            href={diagram.lightSrc}
            target="_blank"
            rel="noopener noreferrer"
          >
            Raw SVG <ExternalLink size={13} aria-hidden="true" />
          </a>
          <a
            className="cd-modal-raw cd-dark"
            href={diagram.darkSrc}
            target="_blank"
            rel="noopener noreferrer"
          >
            Raw SVG <ExternalLink size={13} aria-hidden="true" />
          </a>
          <button
            ref={closeRef}
            type="button"
            className="cd-modal-close"
            aria-label="Close full-size diagram"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        className="cd-modal-stage"
        data-zoom={zoom}
        role="region"
        aria-label={`${diagram.title} diagram canvas`}
      >
        <img
          className="cd-light"
          src={diagram.lightSrc}
          alt={diagram.alt}
          width={diagram.width}
          height={diagram.height}
          style={imgStyle}
        />
        <img
          className="cd-dark"
          src={diagram.darkSrc}
          alt={diagram.alt}
          width={diagram.width}
          height={diagram.height}
          style={imgStyle}
        />
      </div>

      {diagram.legend.length > 0 && (
        <div className="cd-modal-foot">
          <ul className="cd-diagram-legend" aria-label="Diagram color key">
            {diagram.legend.map(item => (
              <li key={item.label} data-tone={item.tone}>
                <i aria-hidden="true" />
                {item.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </dialog>
  );
}

function DocsPin({
  source,
  sourceHref,
  evergreen,
}: {
  source?: string;
  sourceHref?: string;
  evergreen?: boolean;
}) {
  // Evergreen pages link directly to their live source without a stale commit/count pin.
  if (evergreen && source) {
    const href = sourceHref ?? `${DOCS_REPO_URL}/blob/main/${source}`;
    const external = /^https?:\/\//.test(href);
    return (
      <p className="cd-pin">
        Source:{" "}
        <a
          href={href}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
        >
          <code>{source}</code>
          {external && <ExternalLink size={13} aria-hidden="true" />}
        </a>
      </p>
    );
  }
  // A page rendered from a live file is not pinned to DOCS_COMMIT.
  if (source && sourceHref)
    return (
      <p className="cd-pin">
        Rendered from{" "}
        <a href={sourceHref}>
          <code>{source}</code>
        </a>{" "}
        at build time.
      </p>
    );
  return (
    <p className="cd-pin">
      Pinned to OnCo{" "}
      <a
        href={`${DOCS_REPO_URL}/tree/${DOCS_COMMIT}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <code>{DOCS_COMMIT}</code>
      </a>
      , with counts measured at <code>{DOCS_MEASURED_AT}</code>.
      {source && (
        <>
          {" "}
          Source:{" "}
          <a
            href={sourceHref ?? `${DOCS_REPO_URL}/blob/${DOCS_COMMIT}/${source}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <code>{source}</code>
            <ExternalLink size={13} aria-hidden="true" />
          </a>
        </>
      )}
    </p>
  );
}

function DocsIndex() {
  const corePages = DOCS_PAGES.filter(page => !page.folder || page.slug === "schema");
  const schemaSubPages = DOCS_PAGES.filter(page => page.folder === "schema" && page.slug !== "schema");
  const skillPages = DOCS_PAGES.filter(page => page.folder === "skills" && page.slug !== "skills");

  return (
    <article className="cd-article" aria-labelledby="docs-title">
      <p className="cd-kicker">
        <BookOpen size={15} aria-hidden="true" />
        <span>Claims engine docs</span>
      </p>
      <h1 id="docs-title">How OnCo is built.</h1>
      <p className="cd-lede">
        The documentation behind OnCo: how to use the evidence graph with an agent or API, how the
        data model fits together, and how papers become verified claims and compiled decision aids.
      </p>

      <div className="cd-start-banner">
        <div>
          <span className="cd-start-kicker">Recommended starting point</span>
          <strong>End-to-end walkthrough: CREATE-X from paper quote to compiled card</strong>
          <p>
            Follow one clinical question across all five stages: Ingestion, Evidence IR, Argument
            Graph, Reasoning Kernel and Decision Compiler, with real JSON records at every step.
          </p>
        </div>
        <a href="/docs/architecture" className="cd-start-cta">
          Read OnCo architecture <ArrowRight size={15} aria-hidden="true" />
        </a>
      </div>

      <section className="cd-skills-section" aria-labelledby="docs-skills-heading">
        <div className="cd-skills-head">
          <h2 id="docs-skills-heading">
            <FolderOpen size={17} aria-hidden="true" />
            <span>Skills: using OnCo</span>
          </h2>
          <a href="/docs/skills">All skills →</a>
        </div>
        <ol className="cd-index cd-index-skills">
          {skillPages.map(page => (
            <li key={page.slug}>
              <a href={`/docs/${page.slug}`}>{page.title}</a>
              <p>{page.summary}</p>
              <span>
                <code>{page.source}</code>
                {page.sourceHref && (
                  <>
                    {" · "}
                    <a
                      href={page.sourceHref}
                      target={/^https?:\/\//.test(page.sourceHref) ? "_blank" : undefined}
                      rel={/^https?:\/\//.test(page.sourceHref) ? "noopener noreferrer" : undefined}
                    >
                      {/^https?:\/\//.test(page.sourceHref) ? "Live endpoint" : "Raw source"}
                    </a>
                  </>
                )}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <h2 className="cd-section-heading">Architecture and data model</h2>
      <ol className="cd-index">
        {corePages.map(page => (
          <li key={page.slug}>
            <a href={`/docs/${page.slug}`}>{page.title}</a>
            <p>{page.summary}</p>
            <span>
              <code>{page.source}</code>
              {" · "}
              <a
                href={
                  page.sourceHref ??
                  `${DOCS_REPO_URL}/blob/${page.evergreen ? "main" : DOCS_COMMIT}/${page.source}`
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                {page.sourceHref ? "Raw source" : "Source on GitHub"}
              </a>
            </span>
          </li>
        ))}
      </ol>

      <section className="cd-skills-section" aria-labelledby="docs-schema-constants-heading">
        <div className="cd-skills-head">
          <h2 id="docs-schema-constants-heading">
            <FolderOpen size={17} aria-hidden="true" />
            <span>Schema constant catalogues</span>
          </h2>
          <a href="/docs/schema">Schema overview →</a>
        </div>
        <ol className="cd-index cd-index-skills">
          {schemaSubPages.map(page => (
            <li key={page.slug}>
              <a href={`/docs/${page.slug}`}>{page.title}</a>
              <p>{page.summary}</p>
              <span>
                <code>{page.source}</code>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="cd-live-strip" aria-label="Live Explorer views">
        <h2>Explore the live index</h2>
        <div className="cd-live-links">
          <a href="/claims">Claims ledger →</a>
          <a href="/decisions">Clinical decisions →</a>
          <a href="/graph">Reasoning graph →</a>
          <a href="/entities">Entities directory →</a>
          <a href="/evals">Evaluation registry →</a>
        </div>
      </section>

      <DocsPin />
    </article>
  );
}

function DocsArticle({
  doc,
  hash,
  activeSection,
  onSelectSection,
  schemaCatalog,
}: {
  doc: DocPageMeta;
  hash: string;
  activeSection: string | null;
  onSelectSection: (id: string) => void;
  schemaCatalog?: SchemaCatalogSnapshot | null;
}) {
  const [diagram, setDiagram] = useState<DiagramModalState | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const isArchitecture = doc.slug === "architecture";
  const isKernel = doc.slug === "kernel";
  const isCompiler = doc.slug === "compiler";
  const isWide = isArchitecture || isKernel || isCompiler;
  const html = isArchitecture ? "" : (DOCS_HTML_BY_SLUG[doc.slug] ?? "");

  const docIndex = DOCS_PAGES.findIndex(p => p.slug === doc.slug);
  const prevDoc = docIndex > 0 ? DOCS_PAGES[docIndex - 1] : undefined;
  const nextDoc = docIndex >= 0 && docIndex < DOCS_PAGES.length - 1 ? DOCS_PAGES[docIndex + 1] : undefined;

  useEffect(() => {
    if (!hash) return;
    let id = hash.replace(/^#/, "");
    try {
      id = decodeURIComponent(id);
    } catch {
      /* ignore malformed escapes */
    }
    const target = document.getElementById(id);
    if (target && typeof target.scrollIntoView === "function") {
      target.scrollIntoView();
    }
  }, [doc.slug, hash]);

  useEffect(() => {
    const container = bodyRef.current;
    if (!container) return;

    const onClick = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const target = e.target as Element | null;
      const figure = target?.closest(".cd-diagram");
      if (!figure) return;
      const captionLink = target?.closest("figcaption a") as HTMLElement | null;
      const img = target?.closest("img");
      if (!captionLink && !img) return;
      e.preventDefault();

      const lightImg = figure.querySelector("img.cd-light");
      const darkImg = figure.querySelector("img.cd-dark");
      const lightSrc = lightImg?.getAttribute("src");
      const darkSrc = darkImg?.getAttribute("src") ?? lightSrc;
      if (!lightSrc || !darkSrc) return;

      const legend = [...figure.querySelectorAll(".cd-diagram-legend li")]
        .map(li => ({
          tone: (li as HTMLElement).dataset.tone ?? "accent",
          label: li.textContent?.trim() ?? "",
        }))
        .filter(item => item.label);

      setDiagram({
        title: doc.title,
        lightSrc,
        darkSrc,
        alt: lightImg?.getAttribute("alt") ?? `${doc.title} diagram`,
        width: Number(lightImg?.getAttribute("width")) || 1200,
        height: Number(lightImg?.getAttribute("height")) || 600,
        legend,
        trigger: captionLink ?? (figure.querySelector("figcaption a") as HTMLElement | null),
      });
    };

    container.addEventListener("click", onClick);
    return () => container.removeEventListener("click", onClick);
  }, [doc.title, doc.slug]);

  const activeLabel = doc.sections.find(s => s.id === activeSection)?.label;

  return (
    <>
      <article
        className={isWide ? "cd-article cd-article-wide" : "cd-article"}
        aria-labelledby="doc-title"
      >
        <p className="cd-kicker">
          <BookOpen size={15} aria-hidden="true" />
          <a href="/docs">Claims engine docs</a>
        </p>
        <h1 id="doc-title">{doc.title}</h1>

        {doc.sections.length > 0 && (
          <details className="cd-mobile-toc">
            <summary>
              <span>
                On this page{activeLabel ? ` · ${activeLabel}` : ""}
              </span>
              <ChevronDown size={15} aria-hidden="true" />
            </summary>
            <ol>
              {doc.sections.map(sec => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    aria-current={activeSection === sec.id ? "location" : undefined}
                    onClick={() => onSelectSection(sec.id)}
                  >
                    {sec.label}
                  </a>
                </li>
              ))}
            </ol>
          </details>
        )}

        <div className="cd-body" ref={bodyRef}>
          {isArchitecture && <ArchitectureWalkthrough />}
          {isKernel && <KernelArchitectureSection />}
          {isCompiler && <CompilerArchitectureSection />}
          {doc.slug === "schema" && <SchemaDoc />}
          {doc.slug === "schema/entities" && <SchemaEntitiesDoc schemaCatalog={schemaCatalog} />}
          {doc.slug === "schema/populations" && <SchemaPopulationsDoc schemaCatalog={schemaCatalog} />}
          {doc.slug === "schema/results-and-endpoints" && <SchemaResultsDoc schemaCatalog={schemaCatalog} />}
          {doc.slug === "schema/claims-and-reasoning" && <SchemaReasoningDoc schemaCatalog={schemaCatalog} />}
          {doc.slug === "skills" && <SkillsOverviewDoc />}
          {doc.slug === "skills/use-onco-graph" && <SkillUseGraphDoc />}
          {doc.slug === "skills/mcp" && <SkillMcpDoc />}
          {doc.slug === "skills/ingest-paper" && <SkillIngestDoc />}
          {doc.slug === "skills/eval-report" && <SkillEvalReportDoc />}
          {!isArchitecture && html && (
            <div dangerouslySetInnerHTML={{ __html: html }} />
          )}
          {doc.slug === "ingestion" && <IngestionBackfillSection />}
        </div>

        <nav className="cd-pager" aria-label="Documentation pagination">
          {prevDoc ? (
            <a href={`/docs/${prevDoc.slug}`} className="cd-pager-link is-prev">
              <span>
                <ArrowLeft size={14} aria-hidden="true" /> Previous
              </span>
              <strong>{prevDoc.title}</strong>
            </a>
          ) : (
            <a href="/docs" className="cd-pager-link is-prev">
              <span>
                <ArrowLeft size={14} aria-hidden="true" /> Index
              </span>
              <strong>All docs</strong>
            </a>
          )}
          {nextDoc && (
            <a href={`/docs/${nextDoc.slug}`} className="cd-pager-link is-next">
              <span>
                Next <ArrowRight size={14} aria-hidden="true" />
              </span>
              <strong>{nextDoc.title}</strong>
            </a>
          )}
        </nav>

        <DocsPin source={doc.source} sourceHref={doc.sourceHref} evergreen={doc.evergreen} />
      </article>

      {diagram && <DiagramModal diagram={diagram} onClose={() => setDiagram(null)} />}
    </>
  );
}

export function DocsPage({
  slug,
  hash = "",
  schemaCatalog,
}: {
  slug: string;
  hash?: string;
  schemaCatalog?: SchemaCatalogSnapshot | null;
}) {
  const doc = slug ? findDocPage(slug) : undefined;
  const sections = doc?.sections ?? [];
  const [activeSection, setActiveSection] = useActiveSection(sections);
  const sideRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const nav = sideRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !current || nav.scrollWidth <= nav.clientWidth) return;
    const navRect = nav.getBoundingClientRect();
    const curRect = current.getBoundingClientRect();
    if (curRect.left < navRect.left || curRect.right > navRect.right) {
      nav.scrollLeft += curRect.left - navRect.left - (navRect.width - curRect.width) / 2;
    }
  }, [doc?.slug]);

  const corePages = DOCS_PAGES.filter(page => !page.folder);
  const schemaIndex = DOCS_PAGES.find(page => page.slug === "schema");
  const schemaChildren = DOCS_PAGES.filter(page => page.folder === "schema" && page.slug !== "schema");
  const skillsIndex = DOCS_PAGES.find(page => page.slug === "skills");
  const skillChildren = DOCS_PAGES.filter(page => page.folder === "skills" && page.slug !== "skills");

  return (
    <div className="cd-page">
      <div className="shell cd-layout">
        <nav className="cd-side" aria-label="Claims engine docs" ref={sideRef}>
          <a href="/docs" aria-current={!slug ? "page" : undefined}>
            All docs
          </a>
          {corePages.map(page => (
            <Fragment key={page.slug}>
              <a
                href={`/docs/${page.slug}`}
                aria-current={doc?.slug === page.slug ? "page" : undefined}
              >
                {page.title}
              </a>
              {doc?.slug === page.slug && page.sections.length > 0 && (
                <ol className="cd-side-toc" aria-label={`${page.title} sections`}>
                  {page.sections.map(sec => (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.id}`}
                        aria-current={activeSection === sec.id ? "location" : undefined}
                        onClick={() => setActiveSection(sec.id)}
                      >
                        {sec.label}
                      </a>
                    </li>
                  ))}
                </ol>
              )}
            </Fragment>
          ))}
          {schemaIndex && (
            <div className="cd-side-folder" role="group" aria-label="Schema">
              <a
                href="/docs/schema"
                className="cd-side-folder-head"
                aria-current={doc?.slug === "schema" ? "page" : undefined}
              >
                <FolderOpen size={14} aria-hidden="true" />
                <span>Schema</span>
              </a>
              {doc?.slug === "schema" && schemaIndex.sections.length > 0 && (
                <ol className="cd-side-toc" aria-label={`${schemaIndex.title} sections`}>
                  {schemaIndex.sections.map(sec => (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.id}`}
                        aria-current={activeSection === sec.id ? "location" : undefined}
                        onClick={() => setActiveSection(sec.id)}
                      >
                        {sec.label}
                      </a>
                    </li>
                  ))}
                </ol>
              )}
              <div className="cd-side-folder-items">
                {schemaChildren.map(page => (
                  <Fragment key={page.slug}>
                    <a
                      href={`/docs/${page.slug}`}
                      aria-current={doc?.slug === page.slug ? "page" : undefined}
                    >
                      {page.title}
                    </a>
                    {doc?.slug === page.slug && page.sections.length > 0 && (
                      <ol className="cd-side-toc" aria-label={`${page.title} sections`}>
                        {page.sections.map(sec => (
                          <li key={sec.id}>
                            <a
                              href={`#${sec.id}`}
                              aria-current={activeSection === sec.id ? "location" : undefined}
                              onClick={() => setActiveSection(sec.id)}
                            >
                              {sec.label}
                            </a>
                          </li>
                        ))}
                      </ol>
                    )}
                  </Fragment>
                ))}
              </div>
            </div>
          )}
          {skillsIndex && (
            <div className="cd-side-folder" role="group" aria-label="Skills">
              <a
                href="/docs/skills"
                className="cd-side-folder-head"
                aria-current={doc?.slug === "skills" ? "page" : undefined}
              >
                <FolderOpen size={14} aria-hidden="true" />
                <span>Skills</span>
              </a>
              <div className="cd-side-folder-items">
                {skillChildren.map(page => (
                  <Fragment key={page.slug}>
                    <a
                      href={`/docs/${page.slug}`}
                      aria-current={doc?.slug === page.slug ? "page" : undefined}
                    >
                      {page.title}
                    </a>
                    {doc?.slug === page.slug && page.sections.length > 0 && (
                      <ol className="cd-side-toc" aria-label={`${page.title} sections`}>
                        {page.sections.map(sec => (
                          <li key={sec.id}>
                            <a
                              href={`#${sec.id}`}
                              aria-current={activeSection === sec.id ? "location" : undefined}
                              onClick={() => setActiveSection(sec.id)}
                            >
                              {sec.label}
                            </a>
                          </li>
                        ))}
                      </ol>
                    )}
                  </Fragment>
                ))}
              </div>
            </div>
          )}
        </nav>

        {!slug ? (
          <DocsIndex />
        ) : doc ? (
          <DocsArticle
            key={doc.slug}
            doc={doc}
            hash={hash}
            activeSection={activeSection}
            onSelectSection={setActiveSection}
            schemaCatalog={schemaCatalog}
          />
        ) : (
          <article className="cd-article" aria-labelledby="doc-missing-title">
            <p className="cd-kicker">
              <BookOpen size={15} aria-hidden="true" />
              <a href="/docs">Claims engine docs</a>
            </p>
            <h1 id="doc-missing-title">Documentation page not found</h1>
            <p className="cd-lede">
              There is no documentation page at <code>/docs/{slug}</code>. Choose one of the
              guides from the sidebar or return to the{" "}
              <a href="/docs">documentation index</a>.
            </p>
          </article>
        )}
      </div>
    </div>
  );
}
