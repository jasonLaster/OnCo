import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "convex/react";
import {
  ArrowRight,
  Atom,
  BookMarked,
  BookOpen,
  Boxes,
  Building2,
  Calendar,
  ChevronRight,
  CircleAlert,
  Dna,
  FileText,
  FlaskConical,
  GitCommitHorizontal,
  GitFork,
  Goal,
  Hospital,
  Layers3,
  Library,
  Lightbulb,
  Map,
  Microscope,
  Network,
  Pill,
  Quote,
  ScanLine,
  ScrollText,
  ShieldQuestion,
  Signpost,
  UserRound,
  Waypoints,
  type LucideIcon,
} from "lucide-react";
import { api, type OverviewData, type Stats } from "./api";
import { count, label } from "./format";
import { buildHash } from "./router";
import { EditionList } from "./Editions";
import { Heading, SearchBox } from "./ui";

const icons: Record<string, LucideIcon> = {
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

function Metric({
  title,
  value,
  icon: Icon,
  href,
  children,
}: {
  title: string;
  value: number;
  icon: LucideIcon;
  href: string;
  children?: ReactNode;
}) {
  return (
    <div>
      <a href={href}>
        <Icon size={18} />
        <strong>{count(value)}</strong>
        {title}
      </a>
      {children}
    </div>
  );
}

// Overview has totals only. Read each nonempty slice once on request, in small
// batches. A capped slice or missing body must never look like an exact count.
function DefeaterBatch({
  id,
  report,
}: {
  id: string;
  report: (id: string, open: number, known: number) => void;
}) {
  const data = useQuery(api.getSlice, { sliceId: id, kind: "defeater", limit: 150 });
  useEffect(() => {
    if (!data) return;
    const statuses = (data.sections.defeater ?? []).map(r => r.body?.status);
    report(
      id,
      statuses.filter(s => s === "open").length,
      statuses.filter(s => s === "open" || s === "resolved" || s === "residual").length,
    );
  }, [data, id, report]);
  return null;
}
function OpenDefeaters({ stats }: { stats: Stats }) {
  const [active, setActive] = useState(false);
  const [counts, setCounts] = useState<Record<string, { open: number; known: number }>>({});
  const pending = stats.slices.filter(s => s.defeaters && !Object.hasOwn(counts, s.id));
  if (!active)
    return (
      <button className="text" onClick={() => setActive(true)}>
        Check open status
      </button>
    );
  const total = Object.values(counts).reduce(
    (a, b) => ({ open: a.open + b.open, known: a.known + b.known }),
    { open: 0, known: 0 },
  );
  return (
    <span className="meta" role="status">
      {pending.length
        ? "Counting…"
        : total.known === stats.totalDefeaters
          ? count(total.open) + " open"
          : count(total.open) + " open in " + count(total.known) + " checked (partial)"}
      {pending.slice(0, 4).map(s => (
        <DefeaterBatch
          key={s.id}
          id={s.id}
          report={(id, open, known) => setCounts(old => ({ ...old, [id]: { open, known } }))}
        />
      ))}
    </span>
  );
}

export function Overview({
  stats: s,
  data,
  connection,
}: {
  stats: Stats;
  data: OverviewData;
  connection: ReactNode;
}) {
  const [q, setQ] = useState("");
  const seq = data.tip.published;
  const published = data.editions.find(e => e.seq === seq);
  const digest =
    published?.contentSha256 ?? (seq !== null && s.editionSeq === seq ? s.editionContentSha256 : null);
  const max = Math.max(1, ...s.entityCounts.map(c => c.count));
  return (
    <>
      <Heading aside={connection}>Knowledge graph & evidence</Heading>
      <form
        className="home-search"
        onSubmit={e => {
          e.preventDefault();
          location.hash = buildHash("catalog", "", { q: q.trim() });
        }}
      >
        <SearchBox value={q} onChange={setQ} placeholder="Keyword, PMID, NCT or entity ID" />
        <button className="primary">
          Search <ArrowRight size={16} />
        </button>
      </form>
      <div className="metrics panel">
        <Metric title="Entities" icon={Network} value={s.totalEntities} href="#/catalog" />
        <Metric title="Evidence rows" icon={Layers3} value={s.totalEvidenceRows} href="#/conflicts?all=1" />
        <Metric
          title="Paper results"
          icon={FileText}
          value={s.totalPaperResults}
          href="#/catalog?kind=paper&sort=results"
        >
          <span className="meta">{count(s.fullTextPapers)} full-text papers</span>
        </Metric>
        <Metric title="Claims" icon={Quote} value={s.totalClaims} href="#/conflicts?all=1&kind=claim" />
        <Metric
          title="Defeaters"
          icon={ShieldQuestion}
          value={s.totalDefeaters}
          href="#/conflicts?all=1&kind=defeater"
        >
          <OpenDefeaters key={s.syncedAt + data.tip.seq} stats={s} />
        </Metric>
        <Metric title="Source conflicts" icon={CircleAlert} value={s.totalConflicts} href="#/conflicts">
          <span className="meta">{count(s.conflictPapers)} papers</span>
        </Metric>
        <Metric title="Clinical slices" icon={GitFork} value={s.totalSlices} href="#/slices" />
      </div>
      <div className="dashboard">
        <section>
          <div className="spread">
            <h2>Browse by kind</h2>
            <span className="meta">
              {s.entityCounts.length} kinds · {count(s.totalEdges)} connections
            </span>
          </div>
          <div className="kinds">
            {s.entityCounts.map(({ kind, count: n }) => {
              const Icon = icons[kind] ?? Boxes;
              return (
                <a className="panel kind" href={buildHash("catalog", "", { kind })} key={kind}>
                  <Icon size={18} />
                  <span>{label(kind)}</span>
                  <strong>{count(n)}</strong>
                  <ChevronRight size={14} />
                  <i style={{ width: (n / max) * 100 + "%" }} />
                </a>
              );
            })}
          </div>
        </section>
        <aside>
          <h2>Publication</h2>
          <div className="panel pad publication">
            <div className="spread">
              <strong>{seq === null ? "No published edition" : "Edition #" + seq}</strong>
              <span className="commit" title={s.commit}>
                <GitCommitHorizontal size={15} />
                {s.commit.slice(0, 9)}
              </span>
            </div>
            {digest && (
              <>
                <p className="meta">Content SHA-256</p>
                <code>{digest}</code>
              </>
            )}
            <p className="meta">Catalog synced {new Date(s.syncedAt).toLocaleString()}</p>
            {s.editionSeq !== seq && <p>Catalog edition {s.editionSeq ?? "unknown"}</p>}
          </div>
          <div className="panel pad">
            <div className="spread">
              <h2>Recent editions</h2>
              <a href="#/editions">Audit trail →</a>
            </div>
            <EditionList editions={data.editions.slice(0, 3)} published={seq} compact />
          </div>
        </aside>
      </div>
    </>
  );
}
