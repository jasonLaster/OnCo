import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import "./blog.css";
import { BLOG_POSTS, findBlogPost, formatBlogDate, type BlogPost } from "./blogData";

function OncoKernelDiagram() {
  return (
    <figure className="blog-diagram">
      <svg
        viewBox="0 0 760 270"
        role="img"
        aria-label="OnCo reasoning kernel architecture showing how paper results, bindings, cohorts, claims, defeaters, and challenge records flow through ArgumentGraph, the Refutation Audit, the Reasoner, Tumour Board, and Projection Kernel"
      >
        <defs>
          <marker id="blog-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" />
          </marker>
        </defs>
        {/* Left column: Data records */}
        <g className="bd-node">
          <rect x="14" y="16" width="184" height="44" rx="8" />
          <text x="106" y="35" className="bd-title">Paper Result &amp; Binding</text>
          <text x="106" y="51" className="bd-sub">Quoted estimate, arms, clock</text>
        </g>
        <g className="bd-node">
          <rect x="14" y="78" width="184" height="44" rx="8" />
          <text x="106" y="97" className="bd-title">Cohort &amp; Envelope</text>
          <text x="106" y="113" className="bd-sub">Ancestry, protocol bounds</text>
        </g>
        <g className="bd-node">
          <rect x="14" y="140" width="184" height="44" rx="8" />
          <text x="106" y="159" className="bd-title">Claim &amp; Evidence Lines</text>
          <text x="106" y="175" className="bd-sub">Supports / disputes, premises</text>
        </g>
        <g className="bd-node bd-accent">
          <rect x="14" y="202" width="184" height="44" rx="8" />
          <text x="106" y="221" className="bd-title">Defeaters &amp; Challenge</text>
          <text x="106" y="237" className="bd-sub">Negation, searches, setAside</text>
        </g>

        {/* Middle column: Graph & Refutation */}
        <g className="bd-node">
          <rect x="250" y="64" width="176" height="58" rx="8" />
          <text x="338" y="88" className="bd-title">ArgumentGraph</text>
          <text x="338" y="106" className="bd-sub">Gaps, doubts, standing</text>
        </g>
        <g className="bd-node bd-accent">
          <rect x="250" y="156" width="176" height="62" rx="8" />
          <text x="338" y="180" className="bd-title">Refutation Audit</text>
          <text x="338" y="197" className="bd-sub">direct · scoped · indirect</text>
          <text x="338" y="211" className="bd-sub">veto if unanswered</text>
        </g>

        {/* Right column: Reasoner & Surfaces */}
        <g className="bd-node">
          <rect x="478" y="28" width="268" height="56" rx="8" />
          <text x="612" y="51" className="bd-title">Reasoner (GRADE &amp; Decisions)</text>
          <text x="612" y="69" className="bd-sub">Causal ledger · head-to-head only</text>
        </g>
        <g className="bd-node">
          <rect x="478" y="108" width="268" height="56" rx="8" />
          <text x="612" y="131" className="bd-title">Tumour Board &amp; Safety Gates</text>
          <text x="612" y="149" className="bd-sub">3-valued eligibility · 95 safety gates</text>
        </g>
        <g className="bd-node">
          <rect x="478" y="188" width="268" height="56" rx="8" />
          <text x="612" y="211" className="bd-title">Projection Kernel</text>
          <text x="612" y="229" className="bd-sub">Explorer, API, Ask, Decision Aids</text>
        </g>

        {/* Edges */}
        <g className="bd-edge">
          <path d="M 198 38 L 246 82" markerEnd="url(#blog-arrow)" />
          <path d="M 198 100 L 246 95" markerEnd="url(#blog-arrow)" />
          <path d="M 198 162 L 246 108" markerEnd="url(#blog-arrow)" />
          <path d="M 198 224 L 246 196" markerEnd="url(#blog-arrow)" />
          <path d="M 338 122 L 338 152" markerEnd="url(#blog-arrow)" />
          <path d="M 426 86 L 474 56" markerEnd="url(#blog-arrow)" />
          <path d="M 426 176 L 474 72" markerEnd="url(#blog-arrow)" />
          <path d="M 612 84 L 612 104" markerEnd="url(#blog-arrow)" />
          <path d="M 612 164 L 612 184" markerEnd="url(#blog-arrow)" />
        </g>
      </svg>
      <figcaption>
        OnCo&apos;s deterministic reasoning kernel. The Refutation Audit reads the same typed bindings as ArgumentGraph and feeds unanswered direct contradictions directly into GRADE downgrades and option verdicts.
      </figcaption>
    </figure>
  );
}

function SchemaV3LoopDiagram() {
  return (
    <figure className="blog-diagram">
      <svg
        viewBox="0 0 760 230"
        role="img"
        aria-label="Feedback loop connecting Schema V3 Taxonomies, Schema V3 Protocol Specs, Translation Waves 5-6, the Refutation Audit, and blinded multi-agent literature search waves"
      >
        <defs>
          <marker id="blog-arrow-2" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" />
          </marker>
        </defs>
        <g className="bd-node">
          <rect x="14" y="24" width="206" height="66" rx="8" />
          <text x="117" y="48" className="bd-title">Schema V3 Taxonomies</text>
          <text x="117" y="66" className="bd-sub">137 canonical endpoints,</text>
          <text x="117" y="80" className="bd-sub">directionOfBenefit, group kinds</text>
        </g>
        <g className="bd-node">
          <rect x="14" y="128" width="206" height="66" rx="8" />
          <text x="117" y="152" className="bd-title">Schema V3 Protocol Specs</text>
          <text x="117" y="170" className="bd-sub">728+ specs, positivity rules,</text>
          <text x="117" y="184" className="bd-sub">directional time windows</text>
        </g>
        <g className="bd-node">
          <rect x="270" y="128" width="196" height="66" rx="8" />
          <text x="368" y="152" className="bd-title">Translation Waves 5–6</text>
          <text x="368" y="170" className="bd-sub">Envelope exclusions as typed</text>
          <text x="368" y="184" className="bd-sub">claims + open defeaters</text>
        </g>
        <g className="bd-node bd-accent">
          <rect x="270" y="24" width="196" height="66" rx="8" />
          <text x="368" y="48" className="bd-title">Kernel &amp; Refutation Audit</text>
          <text x="368" y="66" className="bd-sub">Grades refuters, surfaces</text>
          <text x="368" y="80" className="bd-sub">437-claim unchallenged queue</text>
        </g>
        <g className="bd-node bd-accent">
          <rect x="520" y="24" width="226" height="66" rx="8" />
          <text x="633" y="48" className="bd-title">Blinded Search Waves</text>
          <text x="633" y="66" className="bd-sub">Isolated searchers, DOI checks,</text>
          <text x="633" y="80" className="bd-sub">blinded second-reader rubric</text>
        </g>
        <g className="bd-node">
          <rect x="520" y="128" width="226" height="66" rx="8" />
          <text x="633" y="150" className="bd-title">Ingest or Record Challenge</text>
          <text x="633" y="167" className="bd-sub">Direct → ingest PaperResult</text>
          <text x="633" y="182" className="bd-sub">Other → claim.challenge.setAside</text>
        </g>

        <g className="bd-edge">
          <path d="M 220 57 L 266 57" markerEnd="url(#blog-arrow-2)" />
          <path d="M 220 161 L 266 161" markerEnd="url(#blog-arrow-2)" />
          <path d="M 368 128 L 368 94" markerEnd="url(#blog-arrow-2)" />
          <path d="M 466 57 L 516 57" markerEnd="url(#blog-arrow-2)" />
          <path d="M 633 90 L 633 124" markerEnd="url(#blog-arrow-2)" />
          <path d="M 520 148 L 444 92" markerEnd="url(#blog-arrow-2)" />
        </g>
      </svg>
      <figcaption>
        How Schema V3 taxonomies, typed protocol specs, enrolment-envelope translation waves, and blinded multi-agent refutation searches reinforce one another.
      </figcaption>
    </figure>
  );
}

function LeanCertPipelineDiagram() {
  return (
    <figure className="blog-diagram">
      <svg
        viewBox="0 0 760 220"
        role="img"
        aria-label="Advisory Lean 4 certificate pipeline showing how a pinned edition is exported deterministically into onco-cert-input-v2 JSON, checked independently by Lean 4 and Python against rules R1 to R11, and reconciled into signed receipts"
      >
        <defs>
          <marker id="blog-arrow-3" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" />
          </marker>
        </defs>
        <g className="bd-node">
          <rect x="14" y="72" width="150" height="68" rx="8" />
          <text x="89" y="96" className="bd-title">Pinned Edition</text>
          <text x="89" y="114" className="bd-sub">77 decision models,</text>
          <text x="89" y="128" className="bd-sub">SHA-256 manifest</text>
        </g>
        <g className="bd-node">
          <rect x="200" y="72" width="156" height="68" rx="8" />
          <text x="278" y="96" className="bd-title">Exporter (v2)</text>
          <text x="278" y="114" className="bd-sub">Run twice, byte-equal</text>
          <text x="278" y="128" className="bd-sub">onco-cert-input-v2</text>
        </g>
        <g className="bd-node bd-accent">
          <rect x="396" y="20" width="176" height="72" rx="8" />
          <text x="484" y="44" className="bd-title">Lean 4.37.1 Checker</text>
          <text x="484" y="62" className="bd-sub">Core + Derivation.lean</text>
          <text x="484" y="76" className="bd-sub">R1 to R11, no sorry</text>
        </g>
        <g className="bd-node">
          <rect x="396" y="120" width="176" height="72" rx="8" />
          <text x="484" y="144" className="bd-title">Python Checker</text>
          <text x="484" y="162" className="bd-sub">Independent impl from</text>
          <text x="484" y="176" className="bd-sub">CONTRACT-v2.md alone</text>
        </g>
        <g className="bd-node bd-accent">
          <rect x="610" y="72" width="136" height="68" rx="8" />
          <text x="678" y="96" className="bd-title">Receipts &amp; CI</text>
          <text x="678" y="114" className="bd-sub">Reconciled summary,</text>
          <text x="678" y="128" className="bd-sub">advisory artifact</text>
        </g>

        <g className="bd-edge">
          <path d="M 164 106 L 196 106" markerEnd="url(#blog-arrow-3)" />
          <path d="M 356 96 L 392 60" markerEnd="url(#blog-arrow-3)" />
          <path d="M 356 116 L 392 152" markerEnd="url(#blog-arrow-3)" />
          <path d="M 572 60 L 606 96" markerEnd="url(#blog-arrow-3)" />
          <path d="M 572 152 L 606 116" markerEnd="url(#blog-arrow-3)" />
        </g>
      </svg>
      <figcaption>
        The advisory certificate workflow exports each decision model twice in separate processes, checks rules R1 to R11 independently in Lean 4 and Python, and reconciles counts, hashes, and axiom lists into a CI artifact.
      </figcaption>
    </figure>
  );
}

function BlogArticle({ post }: { post: BlogPost }) {
  return (
    <div className="shell blog-article-page">
      <a className="blog-back" href="/blog">
        ← Blog
      </a>
      <article className="blog-article">
        <header className="blog-article-head">
          <div className="blog-meta">
            <span>{post.kind}</span>
            <span aria-hidden="true">·</span>
            <span>{post.source}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
          </div>
          <h1>{post.title}</h1>
          <p className="blog-lead">{post.summary}</p>
        </header>
        <div className="blog-prose">
          <Markdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex]}
            components={{
              table: ({ children }) => (
                <div className="blog-table-wrap">
                  <table tabIndex={0}>{children}</table>
                </div>
              ),
              a: ({ href, children }) =>
                href && /^https?:\/\//.test(href) ? (
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {children}
                  </a>
                ) : (
                  <a href={href}>{children}</a>
                ),
              pre: ({ children }) => {
                const child = Array.isArray(children) ? children[0] : children;
                if (
                  child &&
                  typeof child === "object" &&
                  "props" in child &&
                  typeof (child as { props?: { className?: string } }).props?.className === "string"
                ) {
                  const cls = (child as { props: { className: string } }).props.className;
                  if (cls === "language-diagram:onco-kernel") return <OncoKernelDiagram />;
                  if (cls === "language-diagram:schema-v3-loop") return <SchemaV3LoopDiagram />;
                  if (cls === "language-diagram:lean-cert-pipeline") return <LeanCertPipelineDiagram />;
                }
                return <pre>{children}</pre>;
              },
            }}
          >
            {post.body ?? ""}
          </Markdown>
        </div>
      </article>
    </div>
  );
}

export function BlogPage({ slug = "" }: { slug?: string }) {
  if (slug) {
    const post = findBlogPost(slug);
    if (post && post.body) {
      return <BlogArticle post={post} />;
    }
    return (
      <div className="shell blog-page">
        <a className="blog-back" href="/blog">
          ← Blog
        </a>
        <section className="intro">
          <div className="kicker">Not found</div>
          <h1>Post not found</h1>
          <p>No blog post matches “{slug}”.</p>
        </section>
      </div>
    );
  }

  return (
    <div className="shell blog-page">
      <section className="intro">
        <div className="kicker">Writing</div>
        <h1>Blog</h1>
        <p>
          Evidence reviews and other writing from OnCo and the sites around it. Every figure in a piece links back to
          the study it comes from.
        </p>
      </section>
      <ol className="blog-list">
        {BLOG_POSTS.map(post => (
          <li key={post.slug}>
            <a
              className="blog-post"
              href={post.href}
              {...(post.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              <div className="blog-meta">
                <span>{post.kind}</span>
                <span aria-hidden="true">·</span>
                <span>{post.source}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
              </div>
              <h2>{post.title}</h2>
              <p>{post.summary}</p>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}
