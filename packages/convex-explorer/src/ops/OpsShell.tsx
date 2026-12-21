import type { ReactNode } from "react";
import {
  Activity,
  ArrowUpRight,
  Coins,
  Cpu,
  Database,
  LayoutDashboard,
  MessageSquareWarning,
  PieChart,
  ShieldCheck,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import {
  HOUR_MS,
  opsSectionPath,
  whenPt,
  type CurvesData,
  type OpsSection,
} from "./opsModel";
import "./ops.css";

const SECTION_META: Record<
  OpsSection,
  { label: string; title: string; subtitle: string; icon: LucideIcon }
> = {
  overview: {
    label: "Overview",
    title: "Admin & Operations",
    subtitle: "Live compute spend, token efficiency, agent feedback, ingestion pipeline, schema, data quality, and coverage.",
    icon: LayoutDashboard,
  },
  compute: {
    label: "Modal & Compute",
    title: "Modal & Compute",
    subtitle: "Daily spend against the budget cap, hourly regression curves, job-kind breakdown, and branch utilization.",
    icon: Cpu,
  },
  tokens: {
    label: "Token Usage",
    title: "Token Usage",
    subtitle: "Model token consumption, cache hit rates, daily volume, and cost per verified paper result.",
    icon: Coins,
  },
  feedback: {
    label: "Feedback",
    title: "Feedback & Improvements",
    subtitle: "Process friction filed by agents, triage status, expected savings, and measured effects.",
    icon: MessageSquareWarning,
  },
  ingest: {
    label: "Ingest Pipeline",
    title: "Ingest Pipeline",
    subtitle: "Paper queue funnel, source buckets, recent ingestion waves, and searchable extraction status.",
    icon: Workflow,
  },
  schema: {
    label: "Schema",
    title: "Schema & Corpus Inventory",
    subtitle: "Entity kinds, argument-graph record types, edition integrity, and links to the Zod data dictionary.",
    icon: Database,
  },
  quality: {
    label: "Data Quality",
    title: "Data Quality",
    subtitle: "Source conflicts, open defeaters across clinical slices, sync health, and build-time audit reports.",
    icon: ShieldCheck,
  },
  coverage: {
    label: "Coverage",
    title: "Coverage",
    subtitle: "Full-text paper depth, clinical slice decision coverage, claim facet breadth, and world-denominator reports.",
    icon: PieChart,
  },
};

export function OpsShell({
  section,
  curves,
  openFeedback,
  regressedCount,
  children,
}: {
  section: OpsSection;
  curves?: CurvesData;
  openFeedback?: number;
  regressedCount?: number;
  children: ReactNode;
}) {
  const meta = SECTION_META[section];
  const now = curves ? Date.parse(curves.generatedAt) : undefined;
  const latest = curves?.latestJobAt ? Date.parse(curves.latestJobAt) : null;
  const stale = latest !== null && now !== undefined && now - latest > HOUR_MS / 2;

  return (
    <div className="ops-shell">
      <div className="ops-header">
        <div>
          <div className="ops-kicker">
            <Activity size={13} aria-hidden="true" />
            Admin &amp; Ops
          </div>
          <h1>{meta.title}</h1>
          <p className="ops-sub">{meta.subtitle}</p>
        </div>
        {curves && now !== undefined && (
          <div className="ops-fresh">
            <span className={stale ? "is-stale" : undefined}>
              {latest === null ? "Latest job time unavailable" : `Data as of ${whenPt(curves.latestJobAt, now)}`}
              {stale && " · Stale"}
            </span>
            <span>Queried {whenPt(curves.generatedAt)}</span>
          </div>
        )}
      </div>

      <nav className="ops-subnav" aria-label="Admin and operations sections">
        {(Object.keys(SECTION_META) as OpsSection[]).map(key => {
          const item = SECTION_META[key];
          const Icon = item.icon;
          const badge =
            key === "feedback" && openFeedback !== undefined && openFeedback > 0
              ? { text: String(openFeedback), tone: "is-amber" }
              : key === "compute" && regressedCount !== undefined && regressedCount > 0
                ? { text: String(regressedCount), tone: "is-amber" }
                : null;
          return (
            <a
              key={key}
              href={opsSectionPath(key)}
              aria-current={section === key ? "page" : undefined}
            >
              <Icon size={15} aria-hidden="true" />
              {item.label}
              {badge && <span className={`ops-badge ${badge.tone}`}>{badge.text}</span>}
            </a>
          );
        })}
        <span className="ops-subnav-ext">
          <span className="ops-subnav-sep" aria-hidden="true" />
          <a href="/evals">
            Evals <ArrowUpRight size={13} aria-hidden="true" />
          </a>
          <a href="/editions">
            Editions <ArrowUpRight size={13} aria-hidden="true" />
          </a>
          <a href="/claims?focus=contested">
            Conflicts <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </span>
      </nav>

      {children}
    </div>
  );
}
