import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import { Skeleton } from "./ui";

const metrics = [
  ["estUsd", "Modal estimate", "$"],
  ["usdPerJob", "Modal $ per job", "$"],
  ["failedUsd", "Failed jobs", "$"],
  ["failedUsdPct", "Failed share of Modal spend", "%"],
  ["cpuUtilPct", "CPU used vs requested", "%"],
  ["memOverPct", "Jobs over memory request", "%"],
  ["meanWallS", "Mean job wall time", " s"],
  ["tokensPerVerified", "Tokens per verified result", ""],
  ["fullSuiteRuns", "Full-suite runs", ""],
] as const;
type Metric = typeof metrics[number][0];
type Point = { start: string } & Record<Metric, number | null>;
export type Data = {
  generatedAt: string;
  latestJobAt?: string | null;
  check: { key: Metric; median24: number | null; samples: number; status: "ok" | "regressed" | "insufficient" }[];
  hours: Point[];
  days: Point[];
  budget: { modalDailyUsd: number };
  feedback: { open: number; items: { id: string; severity: string; area: string; title: string }[] };
};
const dashboard = makeFunctionReference<"query", { curves: boolean; refreshHour: number }, Data>("ops:dashboard");
const timeZone = "America/Los_Angeles";
const clock = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" });
const date = new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short", day: "numeric", month: "short" });
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
const dayLabel = (ms: number) => date.format(ms).replace(",", "");
const hourLabel = (ms: number) => clock.format(ms) + " PT";
const hour = 3600000;
const format = (n: number | undefined | null, unit: string) => n == null ? "—"
  : unit === "$" ? "$" + n.toFixed(n > 0 && n < .1 ? 4 : 2)
  : n.toLocaleString("en-US", { maximumFractionDigits: 1 }) + unit;

export function periods(data: Data) {
  const now = Date.parse(data.generatedAt);
  const start = Math.floor(now / hour) * hour;
  const today = Date.parse(dayKey.format(now));
  const hours = Array.from({length: 25}, (_, i) => {
    const ms = start - (24 - i) * hour;
    return { label: dayLabel(ms) + " " + hourLabel(ms), point: data.hours.find(p => Date.parse(p.start) === ms) };
  });
  const days = Array.from({length: 14}, (_, i) => {
    // Step through calendar dates at noon UTC, safely within the same PT date even across DST.
    const noon = today + (12 - (13 - i) * 24) * hour;
    return { label: dayLabel(noon), point: data.days.find(p => p.start === dayKey.format(noon)) };
  });
  return { hours, days, now, start };
}

type Series = ReturnType<typeof periods>["hours"];
function Curve({ rows, metric, unit, color }: { rows: Series; metric: Metric; unit: string; color: string }) {
  const values = rows.map(r => r.point?.[metric]);
  const max = Math.max(0, ...values.map(v => v ?? 0));
  if (values.every(v => v == null)) return <span className="meta">No readings</span>;
  const points = values.map((v, i) => v == null ? null : ({
    x: 5 + 240 * i / (values.length - 1), y: 43 - 36 * v / (max || 1),
    text: rows[i]!.label + " · " + format(v, unit),
  }));
  return <div className="ops-curve">
    <svg viewBox="0 0 250 48" role="img" aria-label={points.map(p => p?.text).filter(Boolean).join(", ")}>
      <path d="M5 43H245" stroke="var(--border)" />
      <path d={points.map((p,i) => p ? (points[i-1] ? "L" : "M") + p.x + "," + p.y : "").join("")}
        fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round"/>
      {points.map((p,i) => p && <circle key={i} cx={p.x} cy={p.y} r={i === points.length-1 ? 3.6 : 2.3}
        fill={color}><title>{p.text}</title></circle>)}
    </svg>
    <span className="meta">Peak<br/>{format(max, unit)}</span>
  </div>;
}

export function OpsView({ data }: { data: Data }) {
  const { hours, days, now, start } = periods(data);
  const latest = data.latestJobAt ? Date.parse(data.latestJobAt) : null;
  const stale = latest !== null && now - latest > hour / 2;
  const cap = data.budget.modalDailyUsd, spend = days.at(-1)?.point?.estUsd;
  const current = hours.at(-1)?.point;
  const checks = new Map(data.check.map(v => [v.key, v]));
  return <div className="ops">
    <style>{`
      .ops .ops-grid { display:grid; grid-template-columns: 1.3fr .85fr 1fr 2fr 2fr; align-items:center; gap:18px; padding:14px 20px }
      .ops .ops-grid + .ops-grid { border-top:1px solid var(--border) }
      .ops .ops-curve { display:flex; align-items:center; gap:8px }
      .ops .ops-curve svg { flex:1; width:0; min-width:0; overflow:visible }
      .ops .ops-curve .meta { min-width:60px; white-space:nowrap; text-align:right }
      .ops .ops-top { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:18px }
      .ops .ops-num { font-size:24px; font-weight:650; margin:4px 0 }
      .ops .ops-head { background:var(--tint); border-radius:10px 10px 0 0 }
      .ops .ops-small { display:none }
      .ops b { font-weight:600 }
      @media(max-width:950px) {
        .ops .ops-grid { grid-template-columns:1fr 1fr; gap:10px 22px; padding:16px }
        .ops .ops-grid > b:first-child { grid-column:1/-1 }
        .ops .ops-head { display:none }
        .ops .ops-small { display:block }
      }
      @media(max-width:600px) {
        .ops .ops-top { grid-template-columns:1fr }
        .ops .ops-plot { grid-column:1/-1 }
      }
    `}</style>
    <div className="heading"><div><h1>Operations</h1>Modal jobs and ingestion efficiency</div>
      <div className="meta">
        <div style={{color: stale ? "var(--amber)" : undefined}}>
          {latest === null ? "Latest job time unavailable" : "Data as of " + hourLabel(latest)
            + (dayKey.format(latest) === dayKey.format(now) ? "" : " · " + dayLabel(latest))}
          {stale && " · Stale"}
        </div>
        Queried {dayLabel(now)} · {hourLabel(now)}
      </div>
    </div>
    <div className="ops-top">
      <div className="panel pad">
        <b>Today’s Modal spend</b>
        <div className="ops-num">{format(spend,"$")} <span className="meta">estimated of {format(cap,"$")} daily cap</span></div>
        {spend != null && <div style={{height:6,background:"var(--rail)",borderRadius:4}}>
          <div style={{height:6,width:Math.min(100,100*spend/cap)+"%",background:spend>cap?"var(--amber)":"var(--accent)",borderRadius:4}}/>
        </div>}
        <div className="meta" style={{marginTop:8}}>Completed jobs started since midnight PT. Modal bills daily.</div>
      </div>
      <div className="panel pad"><b>Open feedback · {data.feedback.open}</b>
        {!data.feedback.open && <p className="meta">No open items.</p>}
        {data.feedback.items.map(item => <div key={item.id}><span className="meta">{item.area} · {item.severity} </span>{item.title}</div>)}
        {data.feedback.open > data.feedback.items.length && <div className="meta">Showing the most recently updated items.</div>}
      </div>
    </div>
    <div className="panel">
      <div className="ops-grid ops-head">
        <b>Metric</b><div>Current hour<div className="meta">{hourLabel(start)} · partial</div></div>
        <div>Median, active hours in prior 24</div>
        <div>Last 24 hours<div className="meta">{hourLabel(start-23*hour)} – {hourLabel(start)}</div></div>
        <div>Last 14 days<div className="meta">{days[0]!.label} – {days.at(-1)!.label}</div></div>
      </div>
      {metrics.map(([key,label,unit]) => {
        const check = checks.get(key);
        const median = check && check.samples >= 4 ? check.median24 : null;
        return <div key={key} className="ops-grid">
          <b>{label}</b>
          <div><span className="ops-small meta">{hourLabel(start)} · partial</span><b>{format(current?.[key],unit)}</b>
            {check && <div className="meta" style={{color: check.status === "regressed" ? "var(--amber)" : undefined}}>{check.status}</div>}
          </div>
          <div><span className="ops-small meta">Median, active hours in prior 24</span>{format(median,unit)}
            {check && <div className="meta">{check.samples} active {check.samples === 1 ? "hour" : "hours"}</div>}
          </div>
          <div className="ops-plot"><span className="ops-small meta">Last 24 hours · PT</span>
            <Curve rows={hours.slice(1)} metric={key} unit={unit} color="var(--accent)"/></div>
          <div className="ops-plot"><span className="ops-small meta">{days[0]!.label} – {days.at(-1)!.label}</span>
            <Curve rows={days} metric={key} unit={unit} color="var(--blue)"/></div>
        </div>;
      })}
    </div>
    <p className="meta">Each chart starts at zero and uses its own peak. Gaps indicate missing readings. Medians require four active hours.
      A dollar total is flagged only when both the total and its rate exceed their medians by more than 25%.
      Tokens include cache reads for runs with verification records. Sources are runner traces and the ingestion ledger.</p>
  </div>;
}

export default function Ops() {
  // Recheck freshness during quiet hours. Retain the last reading across subscriptions.
  const interval = hour / 12;
  const [previous, setPrevious] = useState<Data>();
  const [refreshHour, setHour] = useState(() => Math.floor(Date.now() / interval));
  useEffect(() => {
    const timer = setTimeout(() => setHour(Math.floor(Date.now() / interval)), interval - Date.now() % interval + 1000);
    return () => clearTimeout(timer);
  }, [refreshHour]);
  const data = useQuery(dashboard, { curves: true, refreshHour });
  useEffect(() => { if (data) setPrevious(data); }, [data]);
  const reading = data ?? previous;
  return reading ? <OpsView data={reading}/> : <Skeleton/>;
}
