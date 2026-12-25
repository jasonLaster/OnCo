import { useState, type ReactNode } from "react";
import { Check, Copy, Moon, Sun } from "lucide-react";
import { HOUR_MS, opsSectionPath, whenPt, type CurvesData, type OpsSection } from "./opsModel";
import { useTheme } from "../useTheme";
import "./ops.css";

const NAV_TABS: readonly { id: OpsSection; label: string }[] = [
  { id: "overview", label: "Briefing" },
  { id: "workstreams", label: "Workstreams" },
  { id: "compute", label: "Compute" },
  { id: "tokens", label: "Tokens" },
  { id: "feedback", label: "Feedback" },
  { id: "ingest", label: "Ingest" },
  { id: "schema", label: "Schema" },
  { id: "quality", label: "Quality" },
  { id: "coverage", label: "Coverage" },
];

const DEFAULT_HEADLINES: Record<OpsSection, { kicker: string; title: string; lede: string }> = {
  overview: {
    kicker: "Operations briefing",
    title: "Operations & data health",
    lede: "What needs attention now across Modal compute, token efficiency, feedback, ingestion, and corpus quality.",
  },
  workstreams: {
    kicker: "Project progress",
    title: "Workstreams",
    lede: "Problems and goals were drafted by the portfolio manager. Each workstream’s manager estimates the time left. Milestones can serve several goals and count once in the overview.",
  },
  compute: {
    kicker: "Modal & compute",
    title: "Compute spend and runner health",
    lede: "Daily spend against the cap, active hourly regressions, and top cost drivers.",
  },
  tokens: {
    kicker: "Token usage",
    title: "Token cost per verified result",
    lede: "Model token consumption, cache read efficiency, and verified extraction yield.",
  },
  feedback: {
    kicker: "Feedback queue",
    title: "Process friction and improvements",
    lede: "Active issues surfaced by agents first, with completed work and measured effects one click away.",
  },
  ingest: {
    kicker: "Ingest pipeline",
    title: "Paper queue and wave progress",
    lede: "Where papers sit in the extraction funnel, from full-text readiness through span verification.",
  },
  schema: {
    kicker: "Schema & editions",
    title: "Corpus shape and edition integrity",
    lede: "Typed catalogue entities, argument-graph rows, and immutable edition digests.",
  },
  quality: {
    kicker: "Data quality",
    title: "Contested results and open defeaters",
    lede: "Where evidence has source conflicts or open doubts, alongside live sync health.",
  },
  coverage: {
    kicker: "Coverage",
    title: "Full-text depth and clinical slices",
    lede: "How much of the literature is extracted into structured results, claims, and decision models.",
  },
};

function CopyLinkButton() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="ops-copy-btn"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(typeof location !== "undefined" ? location.href : "");
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* Clipboard unavailable. */
        }
      }}
    >
      {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
      {copied ? "Copied" : "Copy link"}
    </button>
  );
}

export function OpsShell({
  section,
  headline,
  lede,
  curves,
  openFeedback,
  regressedCount,
  standalone = true,
  children,
}: {
  section: OpsSection;
  headline?: string;
  lede?: string;
  curves?: CurvesData;
  openFeedback?: number;
  regressedCount?: number;
  standalone?: boolean;
  children: ReactNode;
}) {
  const [dark, toggleDark] = useTheme();
  const defaults = DEFAULT_HEADLINES[section];
  const now = curves ? Date.parse(curves.generatedAt) : undefined;
  const latest = curves?.latestJobAt ? Date.parse(curves.latestJobAt) : null;
  const stale = latest !== null && now !== undefined && now - latest > HOUR_MS / 2;

  const content = (
    <div className="ops-wrap">
      <nav className="ops-subbar" aria-label="Operations sections">
        {NAV_TABS.map(tab => {
          const badge =
            tab.id === "feedback" && openFeedback !== undefined && openFeedback > 0
              ? { text: String(openFeedback), cls: "is-rust" }
              : tab.id === "compute" && regressedCount !== undefined && regressedCount > 0
                ? { text: String(regressedCount), cls: "is-rust" }
                : null;
          return (
            <a
              key={tab.id}
              href={opsSectionPath(tab.id)}
              aria-current={section === tab.id ? "page" : undefined}
            >
              {tab.label}
              {badge && <span className={`ops-badge ${badge.cls}`}>{badge.text}</span>}
            </a>
          );
        })}
      </nav>

      <div className="ops-body">
        <section className="ops-intro">
          <div>
            <div className="ops-kicker">
              <span>{defaults.kicker}</span>
              {curves && now !== undefined && (
                <>
                  <span className="sep">/</span>
                  <span className={stale ? "is-stale" : undefined}>
                    {latest === null ? "Latest job time unavailable" : `Data as of ${whenPt(curves.latestJobAt, now)}`}
                    {stale && " · Stale"}
                  </span>
                </>
              )}
            </div>
            <h1>{headline ?? defaults.title}</h1>
            <p className="ops-lede">{lede ?? defaults.lede}</p>
          </div>
          {curves && (
            <div className="ops-meta">Queried {whenPt(curves.generatedAt)}</div>
          )}
        </section>

        {children}
      </div>
    </div>
  );

  if (!standalone) return content;

  return (
    <div>
      <header className="ops-site-header">
        <nav className="ops-bar" aria-label="Primary">
          <a href="/" className="ops-brand">
            <i aria-hidden="true" />
            OnCo
          </a>
          <div className="ops-nav-links">
            <a href="/entities">Entities</a>
            <span className="ops-nav-sep" aria-hidden="true">·</span>
            <a href="/claims">Claims</a>
            <a href="/decisions">Decisions</a>
            <span className="ops-nav-sep" aria-hidden="true">·</span>
            <a href="/graph">Graph</a>
            <a href="/evals">Evals</a>
            <a href="/ops" aria-current="page">
              Ops
            </a>
            <span className="ops-nav-sep" aria-hidden="true">·</span>
            <a href="/blog">Blog</a>
          </div>
          <div className="ops-bar-actions">
            <button
              type="button"
              className="ops-theme-btn"
              aria-label={dark ? "Use light mode" : "Use dark mode"}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={toggleDark}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <CopyLinkButton />
          </div>
        </nav>
      </header>
      <main className="ops-main" tabIndex={-1}>
        {content}
      </main>
      <footer className="ops-site-footer">
        <strong>OnCo · Operations</strong>
        <span>Live Convex telemetry &amp; corpus health · Research only</span>
        <a href="/ops/schema" style={{ marginLeft: "auto" }}>
          Schema &amp; editions
        </a>
      </footer>
    </div>
  );
}
