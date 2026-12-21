import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import {
  ArrowRight,
  Atom,
  BookMarked,
  BookOpen,
  Boxes,
  Building2,
  Calendar,
  Dna,
  FileText,
  FlaskConical,
  GitFork,
  Goal,
  Hospital,
  Library,
  Lightbulb,
  Map,
  Microscope,
  Pill,
  ScanLine,
  ScrollText,
  Search,
  Signpost,
  UserRound,
  Waypoints,
  X,
  type LucideIcon,
} from "lucide-react";
import { api, type OverviewData, type Stats } from "../api";
import { count, label } from "../format";
import type { IngestSummary } from "../Ingest";
import { ClaimsWalkthrough } from "./ClaimsWalkthrough";
import { kindLabel } from "./entityModel";
import {
  buildEntityGrid,
  buildPipelineRows,
  type EvalSuiteSummary,
} from "./landingModel";
import { claimHref, decisionHref, entitiesHref, entityHref, filterClaimsHref } from "./links";
import { useSsrFallback } from "./ssr";

const ingestSummaryQuery = makeFunctionReference<"query", Record<string, never>, IngestSummary>("ingestQueue:summary");
const evalsCatalogQuery = makeFunctionReference<"query", Record<string, never>, EvalSuiteSummary[]>("evals:catalog");

const KIND_ICONS: Record<string, LucideIcon> = {
  cancer: Microscope,
  trial: FlaskConical,
  paper: FileText,
  drug: Pill,
  target: Goal,
  biomarker: Dna,
  pathway: Waypoints,
  institution: Hospital,
  company: Building2,
  journal: BookMarked,
  person: UserRound,
  technology: Atom,
  term: BookOpen,
  year: Calendar,
  roadmap: Map,
  collection: Library,
  idea: Lightbulb,
  protocol: ScrollText,
  pairing: GitFork,
  section: Signpost,
  bottleneck: ScanLine,
};

type GraphSearchScope = "all" | "claims" | "decisions" | "evidence";

const ENTITY_QUICK_LINKS: readonly { label: string; href: string }[] = [
  { label: "Triple-negative breast cancer", href: entityHref("tnbc", "cancer") },
  { label: "CREATE-X", href: entityHref("create-x", "trial") },
  { label: "Trastuzumab deruxtecan", href: entityHref("trastuzumab-deruxtecan", "drug") },
  { label: "TROP2", href: entityHref("trop2", "target") },
];

const GRAPH_QUICK_LINKS: readonly { label: string; href: string }[] = [
  { label: "Residual TNBC capecitabine", href: filterClaimsHref({ q: "capecitabine", cancer: "breast-cancer" }) },
  { label: "In clinical decisions", href: filterClaimsHref({ focus: "decisions" }) },
  { label: "Contested claims", href: filterClaimsHref({ focus: "contested" }) },
  { label: "Translation assumptions", href: filterClaimsHref({ focus: "transfer" }) },
];

function useDebounced(value: string, ms = 180): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

function EntitySearchBox({ onNavigate }: { onNavigate: (to: string) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const debounced = useDebounced(q.trim(), 180);
  const activeQuery = debounced.length >= 2 ? debounced : "";
  const results = useQuery(
    api.searchEntities,
    activeQuery ? { q: activeQuery, limit: 6 } : "skip",
  );

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = q.trim();
    setOpen(false);
    onNavigate(trimmed ? entitiesHref("", { q: trimmed }) : entitiesHref());
  };

  const items = results?.items ?? [];
  const showMenu = open && activeQuery.length >= 2 && (results === undefined || items.length > 0);

  return (
    <div className="land-search-block" ref={wrapRef}>
      <div className="land-search-anchor">
        <form className="land-search-form" onSubmit={submit} role="search" aria-label="Search oncology entities">
          <label className="land-search-field">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={q}
              onFocus={() => setOpen(true)}
              onChange={e => {
                setQ(e.target.value);
                setOpen(true);
              }}
              placeholder="Search cancers, drugs, targets, trials, papers, PMID or NCT…"
              aria-label="Search cancers, drugs, targets, trials, papers, PMID or NCT"
            />
            {q && (
              <button
                type="button"
                className="icon-clear"
                aria-label="Clear entity search"
                onClick={() => {
                  setQ("");
                  setOpen(false);
                }}
              >
                <X size={15} />
              </button>
            )}
          </label>
          <button type="submit" className="land-search-btn">
            Search <ArrowRight size={15} aria-hidden="true" />
          </button>
        </form>

        {showMenu && (
          <div className="land-dropdown" role="listbox" aria-label="Matching entities">
            {results === undefined ? (
              <div className="land-dropdown-status">Searching corpus…</div>
            ) : (
              <>
                {items.map(e => (
                  <a
                    key={e.entityId}
                    href={entityHref(e.entityId, e.kind)}
                    className="land-dropdown-item"
                    onClick={() => setOpen(false)}
                  >
                    <span className="land-dropdown-kind">{kindLabel(e.kind)}</span>
                    <span className="land-dropdown-main">
                      <strong>{e.name}</strong>
                      {e.tldr && <small>{e.tldr}</small>}
                    </span>
                    <ArrowRight size={14} className="land-dropdown-arrow" aria-hidden="true" />
                  </a>
                ))}
                <a
                  href={entitiesHref("", { q: activeQuery })}
                  className="land-dropdown-all"
                  onClick={() => setOpen(false)}
                >
                  See all matches for “{activeQuery}” <ArrowRight size={13} aria-hidden="true" />
                </a>
              </>
            )}
          </div>
        )}
      </div>

      <div className="land-quick-row">
        <span className="land-quick-label">Try:</span>
        {ENTITY_QUICK_LINKS.map(item => (
          <a key={item.href} href={item.href} className="land-chip">
            {item.label}
          </a>
        ))}
      </div>
    </div>
  );
}

function ArgumentGraphSearchBox({
  stats,
  onNavigate,
}: {
  stats: Stats | null;
  onNavigate: (to: string) => void;
}) {
  const [scope, setScope] = useState<GraphSearchScope>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const debounced = useDebounced(q.trim(), 180);
  const activeQuery = debounced.length >= 2 ? debounced : "";

  const searchClaims = useQuery(
    api.searchClaims,
    activeQuery && (scope === "all" || scope === "claims")
      ? { q: activeQuery, sort: "relevance", limit: 4 }
      : "skip",
  );
  const searchEvidence = useQuery(
    api.searchEvidence,
    activeQuery && (scope === "all" || scope === "evidence")
      ? { q: activeQuery, limit: 4 }
      : "skip",
  );

  const matchingSlices = useMemo(() => {
    if (!activeQuery || !stats || (scope !== "all" && scope !== "decisions")) return [];
    const needle = activeQuery.toLowerCase();
    return stats.slices
      .filter(
        s =>
          s.decisions > 0 &&
          (s.title.toLowerCase().includes(needle) || s.id.toLowerCase().includes(needle)),
      )
      .slice(0, 3);
  }, [activeQuery, stats, scope]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = q.trim();
    setOpen(false);
    if (scope === "decisions") {
      if (matchingSlices[0]) onNavigate(decisionHref(matchingSlices[0].id));
      else onNavigate(trimmed ? filterClaimsHref({ q: trimmed, focus: "decisions" }) : "/decisions");
      return;
    }
    if (scope === "evidence") {
      onNavigate(trimmed ? filterClaimsHref({ q: trimmed }) : "/claims");
      return;
    }
    onNavigate(trimmed ? filterClaimsHref({ q: trimmed }) : "/claims");
  };

  const claims = searchClaims?.items ?? [];
  const evidence = searchEvidence?.items ?? [];
  const claimsLoading = (scope === "all" || scope === "claims") && searchClaims === undefined;
  const evidenceLoading = (scope === "all" || scope === "evidence") && searchEvidence === undefined;
  const hasAny = matchingSlices.length > 0 || claims.length > 0 || evidence.length > 0;
  const isLoading = activeQuery.length >= 2 && (claimsLoading || evidenceLoading) && !hasAny;
  const showMenu = open && activeQuery.length >= 2 && (isLoading || hasAny);

  const placeholder =
    scope === "decisions"
      ? "Search clinical decisions by cancer or treatment setting…"
      : scope === "evidence"
        ? "Search extracted paper results, cohorts, or source conflicts…"
        : "Search claims, clinical decisions, cohorts, endpoints or drugs…";

  return (
    <div className="land-search-block" ref={wrapRef}>
      <div className="land-scope-bar" role="group" aria-label="Argument graph search scope">
        {(
          [
            ["all", "All graph"],
            ["claims", "Claims"],
            ["decisions", "Decisions"],
            ["evidence", "Evidence"],
          ] as const
        ).map(([id, text]) => (
          <button
            key={id}
            type="button"
            aria-pressed={scope === id}
            onClick={() => setScope(id)}
          >
            {text}
          </button>
        ))}
      </div>

      <div className="land-search-anchor">
        <form
          className="land-search-form"
          onSubmit={submit}
          role="search"
          aria-label="Search claims, decisions, and evidence"
        >
          <label className="land-search-field">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={q}
              onFocus={() => setOpen(true)}
              onChange={e => {
                setQ(e.target.value);
                setOpen(true);
              }}
              placeholder={placeholder}
              aria-label={placeholder}
            />
            {q && (
              <button
                type="button"
                className="icon-clear"
                aria-label="Clear argument graph search"
                onClick={() => {
                  setQ("");
                  setOpen(false);
                }}
              >
                <X size={15} />
              </button>
            )}
          </label>
          <button type="submit" className="land-search-btn">
            Explore <ArrowRight size={15} aria-hidden="true" />
          </button>
        </form>

        {showMenu && (
          <div className="land-dropdown" role="listbox" aria-label="Matching argument graph records">
            {isLoading ? (
              <div className="land-dropdown-status">Searching argument graph…</div>
            ) : (
              <>
                {matchingSlices.length > 0 && (
                  <div className="land-dropdown-group">
                    <div className="land-dropdown-heading">Clinical decisions</div>
                    {matchingSlices.map(s => (
                      <a
                        key={s.id}
                        href={decisionHref(s.id)}
                        className="land-dropdown-item"
                        onClick={() => setOpen(false)}
                      >
                        <span className="land-dropdown-kind is-decision">Decision</span>
                        <span className="land-dropdown-main">
                          <strong>{s.title}</strong>
                          <small>
                            {count(s.decisions)} {s.decisions === 1 ? "model" : "models"} · {count(s.claims)} claims
                          </small>
                        </span>
                        <ArrowRight size={14} className="land-dropdown-arrow" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}

                {claims.length > 0 && (
                  <div className="land-dropdown-group">
                    <div className="land-dropdown-heading">Claims</div>
                    {claims.map(c => (
                      <a
                        key={c.key}
                        href={claimHref({ claimKey: c.key })}
                        className="land-dropdown-item"
                        onClick={() => setOpen(false)}
                      >
                        <span className="land-dropdown-kind is-claim">{label(c.claimKind)}</span>
                        <span className="land-dropdown-main">
                          <strong>{c.statement}</strong>
                          <small>
                            {label(c.cancer)}
                            {c.decisions.length > 0 ? " · In decision" : ""}
                            {c.hasConflict ? " · Source conflict" : ""}
                          </small>
                        </span>
                        <ArrowRight size={14} className="land-dropdown-arrow" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}

                {evidence.length > 0 && (
                  <div className="land-dropdown-group">
                    <div className="land-dropdown-heading">Evidence rows</div>
                    {evidence.map(ev => {
                      const href =
                        ev.kind === "paper-result"
                          ? `/graph?node=${encodeURIComponent(`result:${ev.key}`)}`
                          : ev.kind === "claim"
                            ? claimHref({ claimKey: ev.key })
                            : ev.kind === "decision-model" && ev.group
                              ? decisionHref(ev.group)
                              : filterClaimsHref({ q: activeQuery });
                      return (
                        <a
                          key={`${ev.kind}:${ev.key}`}
                          href={href}
                          className="land-dropdown-item"
                          onClick={() => setOpen(false)}
                        >
                          <span className="land-dropdown-kind">{label(ev.kind)}</span>
                          <span className="land-dropdown-main">
                            <strong>{ev.title}</strong>
                            {ev.subtitle && <small>{ev.subtitle}</small>}
                          </span>
                          <ArrowRight size={14} className="land-dropdown-arrow" aria-hidden="true" />
                        </a>
                      );
                    })}
                  </div>
                )}

                <a
                  href={filterClaimsHref({ q: activeQuery })}
                  className="land-dropdown-all"
                  onClick={() => setOpen(false)}
                >
                  Search all claims for “{activeQuery}” <ArrowRight size={13} aria-hidden="true" />
                </a>
              </>
            )}
          </div>
        )}
      </div>

      <div className="land-quick-row">
        <span className="land-quick-label">Jump to:</span>
        {GRAPH_QUICK_LINKS.map(item => (
          <a key={item.href} href={item.href} className="land-chip">
            {item.label}
          </a>
        ))}
      </div>
    </div>
  );
}

export function LandingPage({
  overview,
  onNavigate,
}: {
  overview: OverviewData | undefined;
  onNavigate: (to: string) => void;
}) {
  const stats = overview?.stats ?? null;
  const liveIngest = useQuery(ingestSummaryQuery, {});
  const ingestSummary = useSsrFallback(liveIngest, "ingestQueue:summary", {});
  const liveEvals = useQuery(evalsCatalogQuery, {});
  const evalCatalog = useSsrFallback(liveEvals, "evals:catalog", {});

  const entityGrid = useMemo(() => buildEntityGrid(stats), [stats]);
  const pipelineRows = useMemo(
    () => buildPipelineRows(stats, ingestSummary, evalCatalog),
    [stats, ingestSummary, evalCatalog],
  );

  const publishedSeq = overview?.tip.published ?? stats?.editionSeq ?? null;

  return (
    <div className="landing">
      {/* Section 1: Hero + Entity Search + 21-Kind Corpus Grid */}
      <section className="land-hero" aria-labelledby="land-hero-title">
        <div className="shell">
          <div className="land-hero-copy">
            <div className="kicker">
              OnCo Explorer
              {publishedSeq != null && (
                <>
                  <span>/</span>
                  Edition #{publishedSeq}
                </>
              )}
              {stats && (
                <>
                  <span>/</span>
                  {count(stats.totalEntities)} records · {count(stats.totalEdges)} links
                </>
              )}
            </div>
            <h1 id="land-hero-title" className="land-display">
              Total information dominance <em>on cancer</em>
            </h1>
            <p className="land-lede">
              Every cancer, drug, target, trial, and paper in one linked graph, compiled into
              source-verified claims. Built to answer what works, for whom, and where the evidence
              stops.
            </p>
          </div>

          <EntitySearchBox onNavigate={onNavigate} />

          {entityGrid.length > 0 && (
            <ul className="kind-grid" aria-label="Records by entity kind">
              {entityGrid.map(item => {
                const Icon = KIND_ICONS[item.kind] ?? Boxes;
                return (
                  <li key={item.kind}>
                    <a href={item.href} className="kind-tile">
                      <span className="kind-tile-icon" aria-hidden="true">
                        <Icon size={18} />
                      </span>
                      <span className="kind-tile-text">
                        <strong>{count(item.count)}</strong>
                        <span>{item.label}</span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Section 2: Claims Engine + Argument Graph Search + Interactive Walkthrough */}
      <section className="land-section land-engine" aria-labelledby="land-engine-title">
        <div className="shell">
          <div className="land-section-head">
            <div className="kicker">The claims engine</div>
            <h2 id="land-engine-title">There is rarely a trial for exactly your situation.</h2>
            <p className="land-lede">
              OnCo builds claims around your situation by translating the closest published trials.
              It writes down every step: who was studied, which outcomes were measured, and what has
              to be assumed to carry the results over to you.
            </p>
          </div>

          <ArgumentGraphSearchBox stats={stats} onNavigate={onNavigate} />

          <ClaimsWalkthrough />

          <div className="land-walkthrough-links">
            <a href="/graph/tnbc-residual" className="land-action-link">
              Open interactive reasoning graph <ArrowRight size={15} aria-hidden="true" />
            </a>
            <a href="/decisions/tnbc-residual" className="land-action-link is-secondary">
              Read the full clinical decision report <ArrowRight size={15} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* Section 3: Pipeline Roll-up Table ("From papers to decisions.") */}
      <section className="land-section land-pipeline" aria-labelledby="land-pipeline-title">
        <div className="shell">
          <div className="land-section-head">
            <div className="kicker">What’s been built</div>
            <h2 id="land-pipeline-title">From papers to decisions.</h2>
            <p className="land-lede">
              Every figure runs through the same five-stage pipeline: primary literature, structured
              results, typed claims with open objections, clinical decision models, and continuous
              evaluations.
            </p>
          </div>

          <div className="pipeline-wrap">
            <table className="pipeline-table">
              <thead>
                <tr>
                  <th scope="col">Stage</th>
                  <th scope="col">What it does</th>
                  <th scope="col">Compiled</th>
                  <th scope="col">Explore</th>
                </tr>
              </thead>
              <tbody>
                {pipelineRows.map(row => (
                  <tr key={row.id} data-stage={row.id}>
                    <th scope="row" className="pl-stage">
                      <span className="pl-step">0{row.step}</span>
                      <strong>{row.title}</strong>
                      <span className="pl-sub">{row.subtitle}</span>
                    </th>
                    <td className="pl-desc">
                      <p>{row.summary}</p>
                      {row.chips && row.chips.length > 0 && (
                        <div className="pl-chips">
                          {row.chips.map(chip =>
                            chip.href ? (
                              <a key={chip.label} href={chip.href} className="pl-chip is-link">
                                <span>{chip.label}</span>
                                {chip.value && <strong>{chip.value}</strong>}
                              </a>
                            ) : (
                              <span key={chip.label} className="pl-chip">
                                {chip.value && <strong>{chip.value}</strong>}
                                <span>{chip.label}</span>
                              </span>
                            ),
                          )}
                        </div>
                      )}
                    </td>
                    <td className="pl-counts">
                      {row.metrics.length > 0 ? (
                        <ul className="pl-metric-list">
                          {row.metrics.map((m, i) => (
                            <li key={i}>
                              <strong>{m.value}</strong>
                              <span>{m.label}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="pl-loading">Live from Convex…</span>
                      )}
                    </td>
                    <td className="pl-links">
                      <ul>
                        {row.links.map(link => (
                          <li key={link.href + link.label}>
                            <a href={link.href}>
                              {link.label} <ArrowRight size={13} aria-hidden="true" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {stats && (
            <div className="land-provenance">
              <span>
                Live Convex read model ·{" "}
                {publishedSeq != null ? `Published edition #${publishedSeq}` : "Synced"} ·{" "}
                <code>{stats.commit.slice(0, 9)}</code>
              </span>
              <a href="/editions">
                Edition audit trail <ArrowRight size={13} aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
