
import { useEffect, useRef, useState } from "react";
import { useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import { ArrowRight, ChartNoAxesColumn, Layers, BookOpen, ChevronLeft, ChevronRight, CircleHelp, ListFilter, Search, Trophy, X } from "lucide-react";
import { buildUrl, navigate } from "./router";
import { Empty, Skeleton } from "./ui";
import { atDate, dayFor, matches, scoreReason, standings, type Edition, type Viewed } from "./researchModel";
import { dateLabel, SourceLink, sourceDate, Standing, words, labels } from "./ResearchSources";
import { researchView, themeUrl } from "./themeModel";
import { AuthorRecord, QuestionTest, Themes } from "./ResearchThemes";
import "./research.css";
import "./themes.css";

export const researchBoard = makeFunctionReference<"query", Record<string, never>, Edition | null>("researchBoard:current");
function Authors({ people, day }: { people: ReturnType<typeof standings>; day?: string }) {
  if (!people.length) return <Empty>No attributed statements were available by this date.</Empty>;
  return <div className="rb-scores">
    <h2>Author leaderboard</h2>
    <p>Only original forecasts with a measurable target, a fixed deadline and an independently reviewed outcome count toward a rank.</p>
    {!people.some(p => p.scored) && <p className="rb-note">No forecasts have a scored outcome in this view. Authors are listed by number of statements. Select a name to read their arguments.</p>}
    <div className="rb-table"><table>
      <thead><tr><th>Rank</th><th>Author</th><th>Statements</th><th>Pending</th><th>Met / scored</th><th>Hit rate</th></tr></thead>
      <tbody>{people.map(p => <tr key={p.id}>
        <td>{p.rank ?? "—"}</td><th scope="row"><a href={buildUrl("research", "", { author: p.id, on: day })}>{p.name} <ArrowRight size={14} /></a></th>
        <td>{p.total}</td><td>{p.pending}</td><td>{p.scored ? p.met + " / " + p.scored : "—"}</td>
        <td>{p.rate === null ? "Unranked" : Math.round(p.rate * 100) + "%"}</td>
      </tr>)}</tbody>
    </table></div>
    <p className="rb-caption">Hit rate is the share of scored predictions that were met. Ties share rank. Open questions and factual checks carry no weight.</p>
  </div>;
}

function Statements({ card, on }: { card: Viewed; on?: string }) {
  return card.statements.map(s => <section className="rb-statement" key={s.id}>
    <span className="rb-kicker">Author’s position</span>
    <div className="rb-byline">
      <a href={buildUrl("research", "", { author: s.authorId, on })}>{s.author}</a>
      {s.reportedBy && <span>via {s.reportedBy}</span>}
      <time dateTime={s.source.date}>{sourceDate(s.source)}</time>
      <SourceLink citation={s.source} />
    </div>
    <p className="rb-summary">{s.summary}</p>
    <div className="rb-caption">Paraphrase · {words(s.form)} · {s.modality} · {scoreReason(s, card.step?.forecasts[s.id])}
      {s.source.access !== "full-primary" && " · " + words(s.source.access)}</div>
    {s.revisions.map(r => <div key={r.source.url} className="rb-note">
      <strong>{r.withdrawn ? "Statement withdrawn" : "Author update"} · {dateLabel(r.source.date)}</strong>
      <p>{r.summary}</p><SourceLink citation={r.source} />
    </div>)}
    <h3>Claims and tests</h3>
    {s.claims.map(c => <div key={c.id} className="rb-claim">
      <div><span className="rb-kicker">{c.role === "attributed" ? "Author’s claim" : words(c.role)}</span><p>{c.text}</p>
        {c.needs?.map(key => <p key={key} className="rb-caption">Depends on “{s.claims.find(a => a.id === key)?.text}”</p>)}</div>
      <Standing value={card.step?.status[c.id]} />
    </div>)}
    <div className="rb-watch"><strong>How to check the original claim</strong><p>{s.test}</p><strong>What would change that assessment</strong><p>{s.watch}</p></div>
  </section>);
}

function Gates({ card }: { card: Viewed }) {
  const practical = (g: Viewed["gates"][number]) => g.name === "Commercial backing" || g.name === "Access & production";
  const gate = (g: Viewed["gates"][number]) => <div className="rb-gate" key={g.id}><strong>{g.name}</strong><p>{g.test}</p>
    <div className="rb-routes">{card.routes.map(r => <span key={r.id}>{r.name}
      <Standing value={card.step?.status[g.id + "-via-" + r.id]} /></span>)}</div>
  </div>;
  return <>
    <section>
      <h3>Evidence in patients</h3>
      <p className="rb-caption">Look for evidence about the same treatment in the same group of patients.</p>
      {card.gates.filter(g => !practical(g)).map(gate)}
    </section>
    {card.gates.some(practical) && <section>
      <h3>Access and adoption</h3>
      <p className="rb-caption">Availability and investment can affect who gets a treatment. Neither establishes a clinical benefit.</p>
      {card.gates.filter(practical).map(gate)}
    </section>}
    <div className="rb-watch"><strong>Original tests to watch</strong>{card.watch.map(w => <p key={w}>{w}</p>)}</div>
  </>;
}

function Evidence({ card, day }: { card: Viewed; day: string }) {
  const targets = new Map([...card.gates.map(g => [g.id, g.name] as const),
    ...card.statements.flatMap(s => s.claims.map(c => [c.id, c.text] as const))]);
  return <section className="rb-evidence" id="evidence" tabIndex={-1}>
    <div className="rb-line"><h3>Evidence history</h3><span className="rb-caption">
      {card.studies} active {card.studies === 1 ? "source group" : "source groups"}</span></div>
    {!card.evidence.length && <p className="rb-note">No independent evidence is linked for this date. The question remains open.</p>}
    {card.evidence.map(e => <article key={e.id} className={e.inactive ? "rb-archived" : ""}>
      <div className="rb-byline"><time dateTime={e.source.date}>{sourceDate(e.source)}</time>
        <span>{e.type}</span>{e.inactive && <strong>{e.withdrawal ? "Withdrawn" : "Superseded"}</strong>}</div>
      {e.withdrawal && <div className="rb-alert">
        {e.withdrawal.date > day ? "Later retracted" : "Retracted"} on {dateLabel(e.withdrawal.date)}. Excluded from current evidence.{" "}
        <SourceLink citation={e.withdrawal} label="Retraction notice" />
      </div>}
      <p className="rb-result">{e.finding}</p><p>{e.limitation}</p>
      <details><summary>How this relates to the question</summary>
        {e.lines.map(l => <div className="rb-reason" key={l.target + l.route}>
          <strong>{labels[l.relation]} · {targets.get(l.target)}</strong>
          {l.route && <span> · {card.routes.find(r => r.id === l.route)?.name}</span>}
          <p>{l.reason}</p>
          {l.bridge && <p className="rb-caption"><strong>Where the comparison changes</strong> · {l.bridge.gaps.map(words).join(", ")}. {l.bridge.warrant}</p>}
        </div>)}
      </details>
      <div className="rb-source"><SourceLink citation={e.source} label={e.title} />
        <span className="rb-caption">{e.source.publisher} · {words(e.source.access)}</span></div>
    </article>)}
    {card.evidence.length > 1 && <p className="rb-caption">Multiple readings of one study or transaction count once. Search results and superseded or withdrawn reports are excluded from the active count.</p>}
  </section>;
}

export function Board({ edition, id, params }: { edition: Edition; id: string; params: URLSearchParams }) {
  const day = dayFor(params.get("on"), edition.asOf);
  const on = day === edition.asOf ? undefined : day;
  const view = researchView(edition, id, params);
  const ranking = view === "authors";
  const filters = {
    q: params.get("q") ?? "", author: params.get("author") ?? "",
    kind: params.get("kind") ?? "", topic: params.get("topic") ?? "",
  };
  const cards = edition.cards.map(c => atDate(c, day)).filter(c => c.kind === "bet" || c.statements.length);
  const people = standings(cards);
  const topics = [...new Set(cards.map(c => c.topic))].sort();
  const results = cards.filter(c => matches(c, filters));
  const selected = id ? results.find(c => c.id === id) : results[0];
  const [expanded, expand] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = list.current;
    const active = el?.querySelector<HTMLElement>("[aria-current]");
    if (!el || !active || !el.clientHeight) return;
    const bounds = el.getBoundingClientRect(), row = active.getBoundingClientRect();
    const visibleBottom = Math.min(bounds.bottom, window.innerHeight);
    if (row.bottom > visibleBottom || row.top < bounds.top) el.scrollTop += row.top - bounds.top - 6;
  }, [selected?.id, ranking, day, filters.author, filters.kind, filters.topic, filters.q]);
  useEffect(() => { window.scrollTo(0, 0); }, [view]);
  const link = (id: string) => buildUrl("research", id, { ...filters, on });
  const change = (values: Partial<typeof filters>, replace = false) => navigate(
    buildUrl("research", "", { view: "questions", ...filters, ...values, on }), replace,
  );
  const at = (d?: string) => navigate(buildUrl("research", id, {
    ...Object.fromEntries(params), on: d && d < edition.asOf ? d : undefined,
  }));
  const events = selected?.history.map(v => v.date).filter(d => d < edition.asOf &&
    (selected.kind === "bet" || selected.statements.some(s => s.source.date <= d))) ?? [];
  const before = events.filter(d => d < day).at(-1);
  const after = events.find(d => d > day) ?? (on && edition.asOf);
  const related = selected?.related.flatMap(key => cards.filter(c => c.id === key)) ?? [];
  const theme = !on && selected ? edition.analysis?.themes.find(t => t.cases.includes(selected.id)) : undefined;
  const questions = buildUrl("research", "", { view: "questions", on });
  return <div className="rb">
    <div className="rb-top"><div><h1>Bets &amp; hypotheses</h1>
      <p>OnCo’s questions and tests, with sources. For research only.</p></div>
      <div className="rb-switch" role="navigation" aria-label="Research views">
        {edition.analysis && <a aria-current={view === "themes" ? "page" : undefined} href={themeUrl()}><Layers size={16} />Themes</a>}
        <a aria-current={view === "questions" ? "page" : undefined} href={questions}><BookOpen size={16} />Questions</a>
        {edition.analysis && <a aria-current={view === "forecasts" ? "page" : undefined} href={buildUrl("research", "", { view: "forecasts" })}><ChartNoAxesColumn size={16} />Forecasts</a>}
        <a aria-current={ranking ? "page" : undefined} href={buildUrl("research", "", { view: "authors", on })}><Trophy size={16} />{edition.analysis ? "Authors" : "Leaderboard"}</a>
      </div>
    </div>
    {edition.analysis && (view === "themes" || view === "forecasts") ?
      <Themes edition={edition} analysis={edition.analysis} id={id} params={params} showForecasts={view === "forecasts"} /> : <>
    <div className="rb-tools">
      <span>{cards.filter(c => c.kind === "bet").length} bets · {cards.filter(c => c.kind === "hypothesis").length} hypotheses · {people.length} authors</span>
      <div className="rb-date"><label>Sources as of <input type="date" value={day} max={edition.asOf}
        onChange={e => { if (e.target.value) at(e.target.value); }} /></label>
        <button disabled={!on} onClick={() => at()}>Latest</button></div>
    </div>
    {ranking ? <>
      {!on && edition.analysis && <AuthorRecord edition={edition} analysis={edition.analysis} author={filters.author} />}
      <Authors people={people} day={on} />
    </> : <div className="rb-grid">
      <aside aria-label="Find questions">
        <div className={"rb-filters" + (expanded ? " rb-expanded" : "")}>
          <button type="button" className="rb-mobile rb-toggle" aria-expanded={expanded} aria-controls="research-search"
            onClick={() => expand(!expanded)}><ListFilter size={15} />
            {expanded ? "Hide filters" : "Filter"}<span>· {results.length}</span>
          </button>
          <div className="rb-search"><Search size={17} /><input id="research-search" type="search" aria-label="Search questions and authors"
            value={filters.q} placeholder="Search questions or authors" onChange={e => change({ q: e.target.value }, true)} /></div>
          <select aria-label="Author" value={filters.author} onChange={e => change({ author: e.target.value, kind: "" })}>
            <option value="">All authors</option>
            {filters.author && !people.some(p => p.id === filters.author) && <option value={filters.author}>Author unavailable on this date</option>}
            {people.map(p => <option key={p.id} value={p.id}>{p.name} ({p.total})</option>)}
          </select>
          <div className="rb-choices">
            <select aria-label="Kind" value={filters.kind} onChange={e => change({ kind: e.target.value, ...(e.target.value === "bet" && { author: "" }) })}>
              <option value="">All kinds</option><option value="bet">Bets</option><option value="hypothesis">Hypotheses</option>
            </select>
            <select aria-label="Topic" value={filters.topic} onChange={e => change({ topic: e.target.value })}>
              <option value="">All topics</option>
              {filters.topic && !topics.includes(filters.topic) && <option value={filters.topic}>{filters.topic}</option>}
              {topics.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="rb-line"><span className="rb-caption" role="status"><ListFilter size={14} /> {results.length} {results.length === 1 ? "question" : "questions"}</span>
            {Object.values(filters).some(Boolean) && <a href={questions}><X size={14} />Clear filters</a>}</div>
          <select className="rb-mobile rb-pick" aria-label="Choose a question" value={selected?.id ?? ""}
            onChange={e => { expand(false); navigate(link(e.target.value)); }}>
            {!selected && <option value="">Choose a question</option>}
            {results.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
        <div className="rb-list" ref={list}>
          {results.map(c => <a key={c.id} href={link(c.id)} aria-current={selected === c ? "page" : undefined}>
            <span className="rb-kicker">{c.kind} · {c.topic}</span><strong>{c.title}</strong>
            <span>{c.kind === "bet" ? c.gates.length + " tests" : c.statements.map(s => s.author).join(" · ")}</span>
          </a>)}
        </div>
      </aside>
      {selected ? <div className="rb-detail" key={selected.id}>
        <div className="rb-line">
          <span className="rb-kicker">{selected.kind === "bet" ? "Editorial bet" : "Hypothesis"} · {selected.topic}</span>
          <div className="rb-replay">
            <button aria-label="Earlier date" disabled={!before} onClick={() => at(before)}><ChevronLeft size={15} /> Earlier</button>
            <button aria-label="Later date" disabled={!after} onClick={() => at(after)}>Later <ChevronRight size={15} /></button>
          </div>
        </div>
        <h2>{selected.question}</h2>
        {edition.analysis ? <QuestionTest scope={selected.scope} /> : <p className="rb-scope">{selected.scope}</p>}
        {theme && <div className="rt-related">
          <a href={themeUrl(theme.id)}>Read the analysis · {theme.name} <ArrowRight size={14} /></a>
          <a href={themeUrl(theme.id, "stress")}>Stress test</a>
          <a href={themeUrl(theme.id, "forecasts")}>Next milestones</a>
        </div>}
        <a className="rb-jump" href="#evidence" onClick={e => {
          e.preventDefault();
          document.getElementById("evidence")?.focus();
        }}>{selected.evidence.length ? "See evidence history" : "See evidence gap"} <ArrowRight size={14} /></a>
        {on && <div className="rb-note">Reconstructed from sources public by {dateLabel(day)}. The questions are today’s. Later retractions stay flagged.</div>}
        {selected.kind === "bet" ? <Gates card={selected} /> : <Statements card={selected} on={on} />}
        <Evidence card={selected} day={day} />
        {!!related.length && <section className="rb-related"><h3>Related questions</h3>
          {related.map(c => <a key={c.id} href={buildUrl("research", c.id, { on })}>{c.title} <ArrowRight size={14} /></a>)}
        </section>}
      </div> : <Empty><CircleHelp /><h2>{results.length ? "Question unavailable in this view" : "No matching questions"}</h2>
        <p>Choose another question, change the date or clear the filters.</p>
        <a href={buildUrl("research", "", { view: "questions" })}>All questions at the latest date</a></Empty>}
    </div>}</>}
  </div>;
}

export default function Research({ id, params }: { id: string; params: URLSearchParams }) {
  const edition = useQuery(researchBoard, {});
  if (edition === undefined) return <Skeleton />;
  if (!edition) return <Empty>No research edition has been published yet.</Empty>;
  return <Board edition={edition} id={id} params={params} />;
}
