import { useState } from "react";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { buildUrl } from "./router";
import { atDate } from "./researchModel";
import { consequences, evidenceGroups, filterRoster, type Roster, type ThemeView } from "./themeModel";
import { Cites, dateLabel, sourceDate, SourceLink, Standing, StudyFrame, labels, words } from "./ResearchSources";

const kinds = {
  for: "Supports", against: "Challenges", boundary: "Context", voice: "Author",
  revision: "Author update", withdrawn: "Withdrawn",
};

export function Timeline({ view }: { view: ThemeView }) {
  const days = [...new Set([...view.events.map(e => e.origin.source.date), view.asOf])];
  const [index, select] = useState(days.length - 1);
  const end = days[index]!;
  const events = view.events.filter(e => e.origin.source.date <= end).reverse();
  const cards = view.cards.map(c => atDate(c, end)).filter(c => c.kind === "bet" || c.statements.length);
  const comparison = view.theme.comparison;
  return <>
    <div className="rt-time-controls">
      <div className="rb-line">
        <label htmlFor="rt-moment">Sources through <strong>{dateLabel(end)}</strong></label>
        <div className="rb-replay">
          <button disabled={!index} onClick={() => select(index - 1)}><ChevronLeft size={15} /> Earlier</button>
          <button disabled={index === days.length - 1} onClick={() => select(index + 1)}>Later <ChevronRight size={15} /></button>
          <button disabled={index === days.length - 1} onClick={() => select(days.length - 1)}>Latest</button>
        </div>
      </div>
      <input id="rt-moment" type="range" min={0} max={days.length - 1} value={index} step={1}
        aria-valuetext={dateLabel(end)} onChange={e => select(Number(e.target.value))} />
      <p className="rb-caption">Reconstructed at each publication date. OnCo’s assessment and commentary reflect the latest review. Later withdrawals stay flagged.</p>
    </div>
    {comparison && index === days.length - 1 && <section className="rt-change">
      <h3>What changed the case</h3>
      <div>{[comparison.earlier, comparison.later].map(({ ref, text }) => {
        const { source } = view.sources.get(ref)!;
        return <section key={ref}>
          <time dateTime={source.date}>{sourceDate(source)}</time>
          <p>{text} <Cites refs={[ref]} /></p>
          <button type="button" onClick={() => {
            if (source.date === end) document.getElementById("rt-events")?.focus();
            else {
              select(days.indexOf(source.date));
              document.getElementById("rt-moment")?.focus();
            }
          }}>{source.date === end ? "See latest events" : "View this date"} <ArrowRight size={14} /></button>
        </section>;
      })}</div>
      <p>{comparison.conclusion.text} <Cites refs={comparison.conclusion.refs} /></p>
    </section>}
    <div className="rt-columns">
      <div className="rt-history"><h3 aria-live="polite" id="rt-events" tabIndex={-1}>{events.length} of {view.events.length} events</h3>
        {events.map(({ origin: s, kind, change }) => <section className={"rt-event rt-kind-" + kind} key={s.key}>
          <div className="rt-caption"><time dateTime={s.source.date}>{sourceDate(s.source)}</time>
            <strong>{kinds[kind]}</strong>{s.statement?.author}</div>
          <p>{change} <Cites refs={[s.key]} /></p>
          <div className="rt-history-links"><SourceLink citation={s.source} />
            {s.card.kind === "hypothesis" && !s.card.statements.some(a => a.source.date <= s.source.date) ?
              <a href={buildUrl("research", s.card.id)}>Current question <ArrowRight size={13} /></a> :
              <a href={buildUrl("research", s.card.id, { on: s.source.date })}>Question on this date <ArrowRight size={13} /></a>}</div>
        </section>)}
      </div>
      <aside><section className="rt-side">
        <h3>Questions at this date</h3>
        {cards.length === 0 && <p>The first attributed statement came later.</p>}
        {cards.map(c => <div key={c.id} className="rt-speaker">
          <a href={buildUrl("research", c.id, { on: end })}>{c.title} <ArrowRight size={14} /></a>
          <small>{c.studies} active source {c.studies === 1 ? "group" : "groups"}</small>
          {c.statements.flatMap(s => s.claims.filter(a => a.role === "attributed").map(a =>
            <div className="rt-then" key={a.id}>{a.text}<Standing value={c.step?.status[a.id]} /></div>))}
          {c.gates.map(g => {
            const states = new Set(c.routes.map(r => c.step?.status[g.id + "-via-" + r.id] ?? "open"));
            return <div key={g.id} className="rt-then rb-line">{g.name}<Standing value={states.size > 1 ? "varies" : [...states][0]} /></div>;
          })}
        </div>)}
      </section></aside>
    </div>
  </>;
}

function RemoveFamily({ view }: { view: ThemeView }) {
  const { families } = view;
  const [key, select] = useState(families[0]?.group);
  const chosen = families.find(x => x.group === key);
  if (!chosen) return null;
  return <section className="rt-side rt-remove">
    <h3>Remove a source group</h3>
    <p>Recalculate the linked questions without one study, transaction or other source group. Follow-ups leave with the original.</p>
    <label htmlFor="rt-family">Withhold from the latest assessment</label>
    <select id="rt-family" value={key} onChange={e => select(e.target.value)}>
      {families.map(f => <option key={f.group} value={f.group}>
        {f.changes.length ? "Changes " + f.changes.length + " · " : ""}{f.reports[0]?.title}
      </option>)}
    </select>
    <div aria-live="polite" aria-atomic="true">
      <p>{chosen.reports.length} {chosen.reports.length === 1 ? "reading" : "readings"} removed <Cites refs={chosen.reports.map(e => e.id)} /></p>
      {chosen.changes.length ? chosen.changes.map(c => <div className="rt-impact" key={c.target}>
        <a href={buildUrl("research", c.card.id)}>{c.card.title} <ArrowRight size={13} /></a>
        <p>{c.label}</p>
        <div><Standing value={c.before} /> <ArrowRight size={15} aria-label="becomes" /><Standing value={c.after} /></div>
      </div>) : <p className="rb-note">No claim or test changes category. The amount of supporting evidence can still change.</p>}
    </div>
    <small>{families.filter(f => f.changes.length).length} of {families.length} active groups change at least one category when removed individually.</small>
  </section>;
}

export function StressTest({ view }: { view: ThemeView }) {
  const steps = view.theme.assumptions;
  const [key, set] = useState("");
  const failure = steps.find(s => s.id === key);
  const lost = consequences(steps, key);
  return <div className="rt-columns">
    <section>
      <h3>If an assumption fails</h3>
      <p className="rt-intro">Select a step to see what depends on it. This exercise traces our reasoning. It leaves the evidence and published odds unchanged.</p>
      <div className="rt-chain">
        {steps.map((a, i) => {
          const gone = lost.includes(a);
          return <div key={a.id} className={"rt-step" + (gone ? " rt-lost" : "") + (failure === a ? " rt-break" : "")}>
            <button aria-pressed={failure === a} onClick={() => set(key === a.id ? "" : a.id)}>
              <span>{i + 1}</span><strong>{a.name}</strong>
              <b className={"rt-" + a.status}>{gone ? "Loses support" : key === a.id ? "Assume false" : a.status}</b>
            </button>
            <div>
              {!!a.needs.length && <small>Requires {a.needs.map(n => "step " + (1 + steps.findIndex(x => x.id === n))).join(" and ")}</small>}
              <p>{a.why} <Cites refs={a.refs} /></p>
              {failure === a && <div className="rb-alert" role="status">
                <p>{a.consequence}</p>
                <strong>{lost.length ? "Also loses support" : "No further step depends on this one"}</strong>
                {lost.length > 0 && <ul>{lost.map(x => <li key={x.id}>{x.name}</li>)}</ul>}
                <button onClick={() => set("")}><RotateCcw size={13} /> Reset assumption</button>
              </div>}
            </div>
          </div>;
        })}
      </div>
    </section>
    <aside><RemoveFamily view={view} /></aside>
  </div>;
}

export function TrialAudit({ table }: { table: Roster }) {
  const [enrolling, narrow] = useState(false);
  const [exclude, omit] = useState("");
  const { rows, sponsors, products, posted } = filterRoster(table, enrolling, exclude);
  return <>
    <div className="rt-columns rt-audit">
      <section><h3>Trial count on {dateLabel(table.asOf)}</h3>
        <p className="rt-intro">One row per solid-tumor trial, even when a trial covers several populations. We used actual starts, records posted by the cutoff and matching intervention names. Sponsors were checked against dated exchange filings. <Cites refs={[table.ref]} /></p>
        <div className="rt-controls">
          <label><input type="checkbox" checked={enrolling} onChange={e => narrow(e.target.checked)} /> Recruiting only</label>
          <select aria-label="Omit one sponsor" value={exclude} onChange={e => omit(e.target.value)}>
            <option value="">All sponsors</option>
            {table.issuers.map(s => <option key={s.id} value={s.id}>Omit {s.name}</option>)}
          </select>
        </div>
        <div className="rt-counts" aria-live="polite" aria-atomic="true">
          {[[rows.length, "Trials"], [products, "Products"], [sponsors.length, "Sponsors"], [posted, "Results posted"]].map(([n, label]) =>
            <div key={label}><strong>{n}</strong><small>{label}</small></div>)}
        </div>
        <small>A restricted sample of publicly posted records. Updates can lag. A lower count after filtering cannot disprove a wider market estimate.</small>
      </section>
      <section className="rt-side"><h3>Trials by lead sponsor</h3>
        {sponsors.map(s => <div key={s.id} className="rt-bar">
          <span>{s.name} <Cites refs={[s.filing]} /></span><span><i style={{ width: (100 * s.count / rows.length) + "%" }} /></span><strong>{s.count}</strong>
        </div>)}
        {!sponsors.length && <p>No trials match these filters.</p>}
        <small>Bar lengths show shares of the filtered sample. Numbers beside names open the listing records.</small>
      </section>
    </div>
    <div className="rt-trials"><h3>Matched records</h3>
      <p className="rb-caption">Each link opens the current registry entry. Dates and status below are from the reviewed version.</p>
      {rows.map(r => <a key={r.nct} href={"https://clinicaltrials.gov/study/" + r.nct} target="_blank" rel="noopener noreferrer">
        <span>{r.nct} <ArrowUpRight size={13} /></span><span>{r.product}</span>
        <span>{table.issuers.find(s => s.id === r.sponsor)?.name}</span>
        <small>{r.enrolling ? "Recruiting" : "Active, closed to recruitment"}</small>
        <small>{dateLabel(r.date)}{r.firstResult && " · Results posted"}</small>
      </a>)}
    </div>
  </>;
}

const domains: Record<string, string> = {
  clinical: "Clinical", benchmark: "Benchmark", preclinical: "Preclinical", regulatory: "Regulatory",
  inventory: "Record or report", capital: "Commercial", search: "Search coverage", manufacturing: "Manufacturing",
};

export function EvidenceComparison({ view }: { view: ThemeView }) {
  const [filter, select] = useState("");
  const groups = evidenceGroups(view.cards);
  const choices = [
    { value: "supports", label: "Direct support" },
    { value: "against", label: "Dispute or stop" },
    { value: "indirect", label: "Indirect evidence" },
    { value: "context", label: "Context" },
    { value: "inactive", label: "Withdrawn or superseded" },
    { value: "search", label: "Search coverage" },
  ].map(choice => ({ ...choice, groups: groups.filter(g => {
    if (choice.value === "inactive") return g.reports.some(r => r.inactive);
    if (choice.value === "search") return g.reports.some(r => r.reading.type === "Search coverage");
    if (choice.value === "against") return g.relationships.has("disputes") || g.relationships.has("stop");
    return g.relationships.has(choice.value);
  }) })).filter(choice => choice.groups.length);
  const shown = choices.find(c => c.value === filter)?.groups ?? groups;
  const active = groups.filter(g => g.active).length;
  return <section className="rt-compare">
    <div className="rb-line">
      <h3>Read the evidence together</h3>
      <select value={filter} aria-label="Filter source groups" onChange={e => select(e.target.value)}>
        <option value="">All groups ({groups.length})</option>
        {choices.map(c => <option key={c.value} value={c.value}>{c.label} ({c.groups.length})</option>)}
      </select>
    </div>
    <p className="rt-intro">This theme uses {active} active source {active === 1 ? "group" : "groups"}. Reports from one study, dataset or transaction stay together. Filters apply to whole groups. A source can support one claim and leave another open.</p>
    <div className="rb-caption" role="status">Showing {shown.length} of {groups.length} groups · newest report first</div>
    {shown.map(g => <section key={g.group} className="rt-family">
      <div className="rt-caption"><strong>{g.reports.length === 1 ? "One reading" : g.reports.length + " readings · one source group"}</strong>
        <span>{g.active ? "In current assessment" : g.reports.some(r => r.inactive) ? "Excluded" : "Search only"}</span></div>
      {g.reports.map(({ reading: r, links, inactive }) => <div className="rt-study" key={r.id}>
        <div>
          <div className="rt-caption">
            <time dateTime={r.source.date}>{sourceDate(r.source)}</time>
            <span>{r.frame?.kind === "clinical" ? r.type.split(" · ").slice(0, 2).join(" · ").replace(/ · (\d)/, " · phase $1") :
              domains[r.frame?.kind ?? ""] ?? r.type}</span>
            <span>{words(r.source.access)}</span>
          </div>
          <h4><SourceLink citation={r.source} label={r.title} /></h4>
          {r.withdrawal ? <p className="rb-alert">Retracted on {sourceDate(r.withdrawal)}. Excluded from current evidence.{" "}
            <SourceLink citation={r.withdrawal} label="Notice" /></p> :
            inactive ? <p className="rb-note">Superseded by a later report.</p> : null}
          <StudyFrame reading={r} />
        </div>
        <div>
          <p>{r.finding} <Cites refs={[r.id]} /></p>
          <p className="rt-muted">{r.limitation}</p>
          <details>
            <summary>How this affects {new Set(links.map(l => l.question.id)).size === 1 ? "the question" : "the questions"}</summary>
            {links.map(({ question, line, target }, i) => <div key={i}>
              <strong>{labels[line.relation]} · </strong><a href={buildUrl("research", question.id)}>{target}</a>
              <p>{line.reason}</p>
              {line.bridge && <p className="rb-caption">Differences in {line.bridge.gaps.map(words).join(", ")}. {line.bridge.warrant}</p>}
            </div>)}
          </details>
        </div>
      </div>)}
    </section>)}
  </section>;
}
