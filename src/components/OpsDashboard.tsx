"use client";

import { useEffect, useState } from "react";
import {
  chartDays, count, dayCost, headline, loadOps, pct, shortDay, sortFeedback, STATUS_LABEL, STATUS_ORDER, tokens, tokensByModel, usd, usdSmall, whenUtc,
  type Loaded, type ModalDay, type OpsDashboard as Ops,
} from "@/lib/ops-dashboard";

/**
 * The operations dashboard, read in the reader's browser when the page opens (src/lib/ops-dashboard.ts says why).
 * The page passes no data in: the first render is a short "reading" line, which keeps the hydration payload to the
 * page's own furniture rather than a second copy of every figure.
 *
 * Charts are hand-drawn SVG with a text alternative and the same figures in a table beside them. The two series
 * colours are the reference categorical pair (blue, orange), checked with the data-viz palette validator against
 * this site's card surface in both themes; orange sits under 3:1 on the light card, which is why every figure is
 * also in a visible table rather than only on the bars.
 */

const CONVEX_URL = process.env.NEXT_PUBLIC_OPS_CONVEX_URL;

export function OpsDashboard() {
  const [state, setState] = useState<Loaded>({ data: null, source: "loading" });
  useEffect(() => {
    let live = true;
    loadOps(CONVEX_URL).then((s) => { if (live) setState(s); });
    return () => { live = false; };
  }, []);
  return <OpsDashboardView state={state} />;
}

const VIZ_STYLE = `
.ops-viz { --ops-est: #257de0; --ops-billed: #f47230; }
@media (prefers-color-scheme: dark) { :root:where(:not([data-theme="light"])) .ops-viz { --ops-est: #338ced; --ops-billed: #e76624; } }
[data-theme="dark"] .ops-viz { --ops-est: #338ced; --ops-billed: #e76624; }
[data-theme="contrast"] .ops-viz { --ops-est: #ffffff; --ops-billed: #ffd400; }
`;

function SourceNote({ state }: { state: Loaded }) {
  const d = state.data;
  if (state.source === "loading") return <p className="text-sm text-muted">Reading the latest figures…</p>;
  if (state.source === "failed" || !d) {
    return (
      <p className="card p-4 text-sm">
        The figures could not be loaded: {state.reason ?? "the live source could not be reached"}, and the snapshot that stands in for it
        could not be read either. Nothing on this page is a guess, so it shows nothing rather than an old number.
      </p>
    );
  }
  if (state.source === "live") return <p className="text-xs text-muted">Read from the operations database when you opened this page; the data was written {whenUtc(d.generatedAt)}.</p>;
  return (
    <p className="card p-3 text-sm">
      {d.fixture ? (
        <>
          <strong>Illustrative.</strong> These figures were assembled by hand from Modal billing, the runner&apos;s local traces and the
          ingestion ledger, to show the page before the live source is connected. They are real figures for those days, not a live feed.
        </>
      ) : (
        <>
          <strong>Snapshot.</strong> This is the snapshot written {whenUtc(d.generatedAt)}, shown because {state.reason ?? "the live source could not be reached"}.
          Newer spend will not appear until the next snapshot.
        </>
      )}
    </p>
  );
}

export function OpsDashboardView({ state }: { state: Loaded }) {
  const d = state.data;
  return (
    <div className="ops-viz">
      <style>{VIZ_STYLE}</style>
      <SourceNote state={state} />
      {d && state.source !== "failed" && (
        <>
          <Spend d={d} />
          <Kinds d={d} />
          <Tokens d={d} />
          <Feedback d={d} />
        </>
      )}
    </div>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="card p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-0.5 text-xl font-semibold tabular-nums tracking-tight">{value}</p>
      {note && <p className="mt-0.5 text-xs text-muted">{note}</p>}
    </div>
  );
}

function Spend({ d }: { d: Ops }) {
  const h = headline(d);
  const latest = h.latest;
  const share = latest ? h.latestCost / h.budget : null;
  return (
    <section aria-labelledby="ops-spend" className="mt-6">
      <h2 id="ops-spend" className="text-2xl font-semibold tracking-tight">Modal compute</h2>
      {latest ? (
        <p className="mt-1 text-base">
          {shortDay(latest.day)}: <strong className="tabular-nums">{usd(h.latestCost)}</strong> {h.latestBilled ? "billed" : "estimated from traced jobs"} against
          the {usd(h.budget, 0)} daily budget ({pct(share, share !== null && share < 0.1 ? 1 : 0)}).{" "}
          {h.daysOver > 0
            ? `${h.daysOver} of the last ${h.days} days went over it.`
            : `None of the last ${h.days} days went over it.`}
        </p>
      ) : (
        <p className="mt-1 text-sm text-muted">No Modal spend is recorded in this window.</p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label={`Estimated, ${h.days} days`} value={usd(h.estTotal)} note={`${count(h.jobs)} traced jobs`} />
        <Tile label="Billed by Modal" value={usd(h.billedTotal)} note={h.billedDays ? `${h.billedDays} day${h.billedDays === 1 ? "" : "s"} billed so far` : "no bill issued yet"} />
        <Tile label="Spent on failed jobs" value={pct(h.failedShare)} note={`${usd(h.failedUsd)} on ${count(h.failedJobs)} jobs`} />
        <Tile label="Interrupted runs" value={count(h.interrupted)} note="runs that never wrote a summary" />
      </div>

      <DailyChart days={chartDays(d)} budget={h.budget} />
      {h.untracedBilledDays > 0 && (
        <p className="mt-2 text-xs text-muted">
          {h.untracedBilledDays === 1 ? "One day was" : `${h.untracedBilledDays} days were`} billed with no traced jobs: that spend ran
          outside the runner&apos;s traces, so the estimate cannot see it.
        </p>
      )}
    </section>
  );
}

const W = 480, H = 200, L = 44, R = 8, T = 14, B = 26;

/** A bar whose top corners are rounded and whose foot sits square on the baseline. */
function barPath(x: number, y: number, w: number, h: number): string {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

function niceMax(v: number): number {
  const p = 10 ** Math.floor(Math.log10(Math.max(v, 1)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function DailyChart({ days, budget }: { days: ModalDay[]; budget: number }) {
  if (!days.length) return null;
  const top = niceMax(Math.max(budget, ...days.map((x) => Math.max(x.estUsd, x.billedUsd ?? 0))) * 1.05);
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  const slot = (W - L - R) / days.length;
  const bw = Math.min(18, (slot - 8) / 2);
  const every = days.length > 7 ? 2 : 1;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => top * f);
  const summary = days.map((x) => `${shortDay(x.day)}: estimated ${usd(x.estUsd)}, billed ${x.billedUsd === null ? "not yet" : usd(x.billedUsd)}`).join("; ");
  return (
    <figure className="mt-5">
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="font-medium text-foreground">Spend per day, last {days.length} days</span>
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: "var(--ops-est)" }} />Estimated from traces</span>
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: "var(--ops-billed)" }} />Billed by Modal</span>
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block w-4 border-t-2 border-dashed border-current" />{usd(budget, 0)} budget</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 h-auto w-full max-w-xl" role="img" aria-label={`Modal spend per day against a ${usd(budget, 0)} budget. ${summary}.`}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={v === 0 ? 0.45 : 0.08} />
            <text x={L - 6} y={y(v)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="currentColor" fillOpacity={0.7}>{usd(v, 0)}</text>
          </g>
        ))}
        {days.map((x, i) => {
          const cx = L + slot * i + slot / 2;
          const bars: [string, number | null, string][] = [["var(--ops-est)", x.jobs === 0 && x.estUsd === 0 ? null : x.estUsd, "estimated"], ["var(--ops-billed)", x.billedUsd, "billed"]];
          return (
            <g key={x.day}>
              {bars.map(([fill, v, what], j) => v === null || v <= 0 ? null : (
                <path key={what} d={barPath(cx - bw - 1 + j * (bw + 2), y(v), bw, y(0) - y(v))} fill={fill}>
                  <title>{`${shortDay(x.day)}, ${what}: ${usd(v)}`}</title>
                </path>
              ))}
              {i % every === (days.length - 1) % every && (
                <text x={cx} y={H - 8} textAnchor="middle" fontSize={11} fill="currentColor" fillOpacity={0.8}>{shortDay(x.day)}</text>
              )}
            </g>
          );
        })}
        <line x1={L} x2={W - R} y1={y(budget)} y2={y(budget)} stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 3" />
      </svg>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted">The same figures as a table</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead className="text-left text-xs text-muted">
              <tr><th className="py-1 pr-3 font-medium">Day</th><th className="py-1 pr-3 font-medium text-right">Estimated</th><th className="py-1 pr-3 font-medium text-right">Billed</th><th className="py-1 pr-3 font-medium text-right">Jobs</th><th className="py-1 pr-3 font-medium text-right">Failed</th><th className="py-1 pr-3 font-medium text-right">On failures</th><th className="py-1 pr-3 font-medium text-right">CPU used</th><th className="py-1 pr-3 font-medium text-right">Memory used</th><th className="py-1 font-medium text-right">Interrupted</th></tr>
            </thead>
            <tbody>
              {[...days].reverse().map((x) => (
                <tr key={x.day} className="border-t border-border">
                  <td className="py-1 pr-3 whitespace-nowrap">{shortDay(x.day)}{dayCost(x) > budget ? " (over)" : ""}</td>
                  <td className="py-1 pr-3 text-right">{x.jobs === 0 && x.estUsd === 0 ? "no traces" : usd(x.estUsd)}</td>
                  <td className="py-1 pr-3 text-right">{x.billedUsd === null ? "not yet" : usd(x.billedUsd)}</td>
                  <td className="py-1 pr-3 text-right">{count(x.jobs)}</td>
                  <td className="py-1 pr-3 text-right">{count(x.failedJobs)}</td>
                  <td className="py-1 pr-3 text-right">{usd(x.failedUsd)}</td>
                  <td className="py-1 pr-3 text-right">{x.jobs ? `${x.cpuUtilPct}%` : ""}</td>
                  <td className="py-1 pr-3 text-right">{x.jobs ? `${x.memUtilPct}%` : ""}</td>
                  <td className="py-1 text-right">{count(x.interruptedRuns)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

/** A thin magnitude bar for a table cell; the number beside it carries the value. */
function Meter({ share, color = "var(--ops-est)" }: { share: number; color?: string }) {
  return (
    <span aria-hidden className="ml-2 inline-block h-1.5 w-16 rounded-full bg-foreground/10 align-middle">
      <span className="block h-1.5 rounded-full" style={{ width: `${Math.max(2, Math.min(100, share * 100))}%`, background: color }} />
    </span>
  );
}

function Kinds({ d }: { d: Ops }) {
  const kinds = [...d.modal.byKind].sort((a, b) => b.estUsd - a.estUsd);
  const classes = [...d.modal.byBranchClass].sort((a, b) => b.estUsd - a.estUsd);
  const max = Math.max(1e-9, ...kinds.map((k) => k.estUsd));
  if (!kinds.length && !classes.length) return null;
  return (
    <section aria-labelledby="ops-kinds" className="mt-10">
      <h2 id="ops-kinds" className="text-xl font-semibold tracking-tight">Where the compute went</h2>
      <p className="mt-1 text-sm text-muted">
        Estimated from traced jobs. &ldquo;Used&rdquo; is the share of the CPU and memory each job reserved that it actually used; a low figure is
        money spent holding capacity idle.
      </p>
      {kinds.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead className="text-left text-xs text-muted">
              <tr><th className="py-1 pr-3 font-medium">Kind of job</th><th className="py-1 pr-3 font-medium text-right">Jobs</th><th className="py-1 pr-3 font-medium">Estimated</th><th className="py-1 pr-3 font-medium text-right">On failures</th><th className="py-1 pr-3 font-medium text-right">CPU used</th><th className="py-1 font-medium text-right">Memory used</th></tr>
            </thead>
            <tbody>
              {kinds.map((k) => (
                <tr key={k.kind} className="border-t border-border">
                  <td className="py-1 pr-3"><code>{k.kind}</code></td>
                  <td className="py-1 pr-3 text-right">{count(k.jobs)}</td>
                  <td className="py-1 pr-3 whitespace-nowrap">{usd(k.estUsd)}<Meter share={k.estUsd / max} /></td>
                  <td className="py-1 pr-3 text-right">{usd(k.failedUsd)} <span className="text-xs text-muted">({pct(k.estUsd ? k.failedUsd / k.estUsd : null)})</span></td>
                  <td className="py-1 pr-3 text-right">{k.cpuUtilPct}%</td>
                  <td className="py-1 text-right">{k.memUtilPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {classes.length > 0 && (
        <>
          <h3 className="mt-6 text-base font-semibold">By kind of branch</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full max-w-md text-sm tabular-nums">
              <thead className="text-left text-xs text-muted"><tr><th className="py-1 pr-3 font-medium">Branch</th><th className="py-1 pr-3 font-medium text-right">Jobs</th><th className="py-1 font-medium text-right">Estimated</th></tr></thead>
              <tbody>
                {classes.map((c) => (
                  <tr key={c.class} className="border-t border-border"><td className="py-1 pr-3">{c.class}</td><td className="py-1 pr-3 text-right">{count(c.jobs)}</td><td className="py-1 text-right">{usd(c.estUsd)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function Tokens({ d }: { d: Ops }) {
  const models = tokensByModel(d);
  const tasks = [...d.tokens.byTaskKind].sort((a, b) => b.uncached + b.cacheRead - (a.uncached + a.cacheRead));
  return (
    <section aria-labelledby="ops-tokens" className="mt-10">
      <h2 id="ops-tokens" className="text-xl font-semibold tracking-tight">Model tokens and what they bought</h2>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Tile label="Modal spend per verified result" value={usdSmall(d.yield.costPerVerifiedResultUsd)} note="a result whose quotation matched its source" />
        <Tile label="Uncached input tokens per verified result" value={tokens(d.yield.tokensPerVerifiedResult)} note="cache reads are cheaper and not counted here" />
      </div>
      {models.length > 0 && (
        <>
          <h3 className="mt-6 text-base font-semibold">By model</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead className="text-left text-xs text-muted"><tr><th className="py-1 pr-3 font-medium">Provider</th><th className="py-1 pr-3 font-medium">Model</th><th className="py-1 pr-3 font-medium text-right">Requests</th><th className="py-1 pr-3 font-medium text-right">Uncached input</th><th className="py-1 pr-3 font-medium text-right">Cache reads</th><th className="py-1 font-medium text-right">Output</th></tr></thead>
              <tbody>
                {models.map((m) => (
                  <tr key={`${m.provider}/${m.model}`} className="border-t border-border">
                    <td className="py-1 pr-3">{m.provider}</td><td className="py-1 pr-3"><code>{m.model}</code></td>
                    <td className="py-1 pr-3 text-right">{m.requests ? count(m.requests) : "not recorded"}</td>
                    <td className="py-1 pr-3 text-right">{tokens(m.uncached)}</td><td className="py-1 pr-3 text-right">{tokens(m.cacheRead)}</td><td className="py-1 text-right">{tokens(m.output)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {tasks.length > 0 && (
        <>
          <h3 className="mt-6 text-base font-semibold">By kind of task</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead className="text-left text-xs text-muted"><tr><th className="py-1 pr-3 font-medium">Task</th><th className="py-1 pr-3 font-medium text-right">Count</th><th className="py-1 pr-3 font-medium text-right">Uncached input</th><th className="py-1 pr-3 font-medium text-right">Cache reads</th><th className="py-1 pr-3 font-medium text-right">Output</th><th className="py-1 pr-3 font-medium text-right">Results added</th><th className="py-1 font-medium text-right">Verified</th></tr></thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.kind} className="border-t border-border">
                    <td className="py-1 pr-3">{t.kind}</td><td className="py-1 pr-3 text-right">{count(t.tasks)}</td>
                    <td className="py-1 pr-3 text-right">{tokens(t.uncached)}</td><td className="py-1 pr-3 text-right">{tokens(t.cacheRead)}</td><td className="py-1 pr-3 text-right">{tokens(t.output)}</td>
                    <td className="py-1 pr-3 text-right">{count(t.resultsAdded)}</td><td className="py-1 text-right">{count(t.verifiedResults)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function Feedback({ d }: { d: Ops }) {
  const items = sortFeedback(d.feedback.items);
  const open = d.feedback.open;
  return (
    <section aria-labelledby="ops-feedback" className="mt-10">
      <h2 id="ops-feedback" className="text-xl font-semibold tracking-tight">
        {open === 0 ? "Improvements: nothing open" : `Improvements: ${count(open)} open`}
      </h2>
      <p className="mt-1 text-sm text-muted">
        Filed by agents when something in the process cost them time or money, with what each change was expected to save and, once it
        is done, what it was measured to save.
      </p>
      <ul className="mt-3 flex flex-wrap gap-2 text-xs" aria-label="Count by status">
        {STATUS_ORDER.map((s) => (
          <li key={s} className="rounded-full border border-border px-2.5 py-0.5"><span className="text-muted">{STATUS_LABEL[s]}</span> <span className="tabular-nums font-medium">{count(d.feedback.byStatus[s] ?? 0)}</span></li>
        ))}
      </ul>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No improvement has been filed yet.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((f) => (
            <li key={f.id} className="card p-4">
              <p className="text-xs text-muted">
                <span className="font-medium text-foreground">{STATUS_LABEL[f.status] ?? f.status}</span> · {f.area} · {f.severity} · filed {shortDay(f.createdAt)}
              </p>
              <p className="mt-1 font-medium">{f.title}</p>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                {f.expectedSaving && (<><dt className="text-muted">Expected</dt><dd>{f.expectedSaving}</dd></>)}
                {f.status === "done" && (<><dt className="text-muted">Measured</dt><dd>{f.measuredEffect ?? "Not measured yet."}</dd></>)}
                {f.resolvedBy && (<><dt className="text-muted">Resolved by</dt><dd><code>{f.resolvedBy}</code></dd></>)}
                {f.evidenceRef && (<><dt className="text-muted">Evidence</dt><dd>{f.evidenceRef}</dd></>)}
              </dl>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
