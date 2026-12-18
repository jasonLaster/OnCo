import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { buildUrl, navigate } from "./router";
import type { Edition } from "./researchModel";
import {
  authorHistory, filterForecasts, filterThemes, forecastScore, readings, readTheme, stances, themeForQuestion, themeUrl,
  type Analysis, type Forecast, type Theme, type ThemeView,
} from "./themeModel";
import { Cites, dateLabel, SourceLink, SourceScope, sourceDate, Standing } from "./ResearchSources";
import { EvidenceComparison, StressTest, Timeline, TrialAudit } from "./ResearchTests";

function Stance({ theme }: { theme: Theme }) {
  return <span className={"rt-stance rt-" + theme.stance}>{stances[theme.stance]}</span>;
}

function Probability({ forecast: f }: { forecast: Forecast }) {
  return <span className="rt-prob"><strong>{f.probability}%</strong>
    <span aria-hidden="true"><i style={{ width: f.probability + "%" }} /></span></span>;
}

function ForecastSummary({ theme }: { theme: Theme }) {
  return <div className="rt-forecast-summary">
    <div className="rb-line"><strong>OnCo forecasts</strong>
      <a href={themeUrl(theme.id, "forecasts")}>How we’ll judge them <ArrowRight size={14} /></a></div>
    {theme.forecasts.map(f => <a key={f.id} className="rt-short" href={themeUrl(theme.id, "forecasts", { call: f.id })}>
      <span>{f.question}<small>By {dateLabel(f.by)}</small></span><Probability forecast={f} /></a>)}
    <p className="rb-caption">Each percentage estimates the chance of a public event by its deadline.</p>
  </div>;
}

type Props = { edition: Edition; analysis: Analysis };

export function QuestionTest({ scope }: { scope: string }) {
  return <p className="rb-scope"><strong>OnCo’s test</strong> {scope}</p>;
}

function ThemeHeading({ view, featured = false }: { view: ThemeView; featured?: boolean }) {
  const { theme, primary, asOf } = view;
  return <div className="rt-head">
    <div className="rt-caption rt-subject">
      <span className="rb-kicker">{primary.kind === "bet" ? "The bet" : "The hypothesis"}</span>
      <span className="rt-subject-name">{theme.name}</span>
      {!featured && <a href={buildUrl("research", primary.id)}>View argument <ArrowUpRight size={14} /></a>}
    </div>
    <h2>{primary.question}</h2>
    <QuestionTest scope={primary.scope} />
    <div className="rt-assessment">
      <div className="rt-caption"><strong>OnCo’s assessment</strong><Stance theme={theme} />
        {!featured && <time dateTime={asOf}>Reviewed {dateLabel(asOf)}</time>}
      </div>
      <p>{theme.headline}</p>
    </div>
  </div>;
}

function ThemeIndex({ views, edition }: { views: ThemeView[]; edition: Edition }) {
  const [query, setQuery] = useState("");
  const [speaker, setSpeaker] = useState("");
  const [topic, setTopic] = useState("");
  const topics = [...new Set(views.map(v => v.primary.topic))].sort();
  const people = new Map(views.flatMap(v => v.authors.map(a => [a.original.authorId, a.original.author] as const)));
  const results = filterThemes(views, query, speaker, topic);
  const feature = !query.trim() && !speaker && !topic ? results[0] : undefined;
  return <>
    <div className="rt-meta"><span>{views.length} themes · {views.reduce((n, v) => n + v.theme.forecasts.length, 0)} forecasts</span>
      <span>Evidence through {dateLabel(edition.asOf)}</span></div>
    {feature && <div className="rt-cover">
      <div><ThemeHeading view={feature} featured />
        <a className="rt-primary" href={themeUrl(feature.theme.id)}>Read the analysis <ArrowRight size={16} /></a>
      </div>
      <ForecastSummary theme={feature.theme} />
    </div>}
    <section className="rt-index">
      <div className="rb-line rt-filter"><h3 aria-live="polite">{feature ? "Explore the other themes" :
        results.length + (results.length === 1 ? " theme" : " themes")}</h3>
        <div className="rt-controls">
          <div className="rb-search"><Search size={16} /><input type="search" aria-label="Search themes" placeholder="Search themes or sources"
            value={query} onChange={e => setQuery(e.target.value)} /></div>
          {topics.length > 1 && <select aria-label="Filter themes by topic" value={topic} onChange={e => setTopic(e.target.value)}>
            <option value="">All topics</option>{topics.map(t => <option key={t}>{t}</option>)}
          </select>}
          <select aria-label="Filter themes by author" value={speaker} onChange={e => setSpeaker(e.target.value)}>
            <option value="">All authors</option>{[...people].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </div>
      </div>
      <div className="rt-rows">
        {results.filter(v => v !== feature).map(({ theme: t, primary, names, sources }) => <a className="rt-row" key={t.id} href={themeUrl(t.id)}>
          <span className="rt-index-name"><strong>{t.name}</strong>
            {!!names.length && <small>Sources include {names.join(" · ")}</small>}</span>
          <span><span className="rb-kicker">{primary.kind}</span>{primary.question}</span>
          <Stance theme={t} /><small>{new Set([...sources.values()].map(s => s.source.url)).size} sources</small>
          <ChevronRight size={17} />
        </a>)}
        {!results.length && <div className="rt-empty">No themes match these filters. <button onClick={() => { setQuery(""); setSpeaker(""); setTopic(""); }}>Reset</button></div>}
      </div>
    </section>
    <p className="rt-method">OnCo frames each question and proposes a test. Read the linked paraphrases for what each author actually said. The evidence reflects the date of the review.</p>
  </>;
}

function ForecastList({ views, asOf }: { views: ThemeView[]; asOf: string }) {
  const [order, sort] = useState("deadline");
  const [filter, select] = useState("");
  const [query, setQuery] = useState("");
  const all = filterForecasts(views, query, filter).sort((a, b) =>
    order === "high" ? b.f.probability - a.f.probability : order === "low" ? a.f.probability - b.f.probability : a.f.by.localeCompare(b.f.by));
  const { score, count } = forecastScore(all.map(x => x.f));
  return <div className="rt-ledger">
    <div className="rt-meta"><span aria-live="polite">OnCo · {all.length} {all.length === 1 ? "forecast" : "forecasts"} · {count} scored</span><span>As of {dateLabel(asOf)}</span></div>
    <h2>What we expect to see</h2>
    <p className="rt-deck">Each percentage is OnCo’s estimate of the chance of a specific event by a deadline. A study can start or a deal can close while the underlying hypothesis remains open. Select a forecast to see how we’ll score it.</p>
    <div className="rt-controls">
      <div className="rb-search"><Search size={16} /><input type="search" aria-label="Search forecasts" placeholder="Search forecasts or trial IDs"
        value={query} onChange={e => setQuery(e.target.value)} /></div>
      <select aria-label="Forecast theme" value={filter} onChange={e => select(e.target.value)}>
        <option value="">All themes</option>{views.map(v => <option key={v.theme.id} value={v.theme.id}>{v.theme.name}</option>)}
      </select>
      <select aria-label="Forecast order" value={order} onChange={e => sort(e.target.value)}>
        <option value="deadline">Earliest deadline</option><option value="high">Highest probability</option><option value="low">Lowest probability</option>
      </select>
      {score !== null && <span>Brier score {score.toFixed(3)}</span>}
    </div>
    <div className="rt-rows">{all.map(({ f, theme }) => <a key={f.id} className="rt-frow" href={themeUrl(theme.id, "forecasts", { call: f.id })}>
      <time dateTime={f.by}>{dateLabel(f.by)}</time><span><small>{theme.name}</small>{f.question}</span>
      <Probability forecast={f} /><span className="rt-outcome">{f.decision?.result ?? (asOf > f.by ? "Review due" : "Open")}</span><ChevronRight size={17} />
    </a>)}
      {!all.length && <div className="rt-empty">No forecasts match these filters. <button onClick={() => { setQuery(""); select(""); }}>Reset</button></div>}
    </div>
    <p className="rt-method">The wording, probability and deadline are fixed at publication. A later edition can record a decision with a dated source. The Brier score averages squared errors on yes and no outcomes. Lower is better. Unresolved calls stay out of the score.</p>
  </div>;
}

export function AuthorRecord({ analysis, edition, author }: Props & { author: string }) {
  const entries = authorHistory(analysis.themes.map(theme => readTheme(edition, theme)));
  const people = new Map(entries.map(a => [a.original.authorId, a.original.author]));
  const active = people.has(author) ? author : entries[0]?.original.authorId;
  if (!active) return null;
  const notes = entries.filter(a => a.original.authorId === active).sort((a, b) => a.original.source.date.localeCompare(b.original.source.date));
  return <section className="rt-record">
    <h2>Author histories</h2>
    <p>What was public at the time and what came later. The comparisons use the sources in this edition. These editorial readings carry no points.</p>
    <div className="rt-people">{[...people].map(([id, name]) => <a key={id} href={buildUrl("research", "", { view: "authors", author: id })}
      aria-current={active === id ? "page" : undefined}>{name}</a>)}</div>
    <div className="rt-notes" key={active}>{notes.map((a, i) => <details key={a.statement} open={i === 0}>
      <summary><time dateTime={a.original.source.date}>{sourceDate(a.original.source)}</time> <strong>{a.view.theme.name}</strong>
        <span>{readings[a.reading]}</span></summary>
      <p><strong>Paraphrase</strong> · {a.original.summary}</p>
      <p><strong>At the time</strong> · {a.before}</p>
      <SourceScope view={a.view}>
        <p><strong>Our assessment</strong> · {a.after} <Cites refs={a.refs} /></p>
      </SourceScope>
      {a.claims.map(c => <div className="rt-comparison" key={c.id}>
        <div>{c.text}</div>
        <div><a href={buildUrl("research", a.card, { on: a.original.source.date })}>At publication</a>
          <Standing value={c.then} /></div>
        <div><a href={buildUrl("research", a.card)}>Latest review</a><Standing value={c.now} /></div>
      </div>)}
      {a.original.revisions.map(r => <p key={r.source.url}><SourceLink citation={r.source} label="Author update" /> · {r.summary}</p>)}
      <div className="rt-source-actions"><SourceLink citation={a.original.source} label="Original statement" />
        <a href={themeUrl(a.view.theme.id, "timeline")}>Review timeline <ArrowRight size={14} /></a></div>
    </details>)}</div>
    <a href={buildUrl("research", "", { author: active })}>All questions with {people.get(active)} <ArrowRight size={14} /></a>
  </section>;
}

function Essay({ view, analysis }: { view: ThemeView; analysis: Analysis }) {
  const { theme: t, cards, authors } = view;
  const copy = [["Evidence so far", t.caseFor], ["The strongest objection", t.rival],
    ["Where we land", t.verdict], ["What we checked", t.search]] as const;
  return <div className="rt-columns">
    <div className="rt-essay">
      <p className="rt-lead">{t.lead}</p>
      {copy.map(([title, section]) => <section key={title}>
      <h3>{title}</h3><p>{section.text} <Cites refs={section.refs} /></p></section>)}
      <div className="rt-essay-nav"><a href={themeUrl(t.id, "timeline")}>Reconstruct the timeline <ArrowRight size={15} /></a>
        <a href={themeUrl(t.id, "stress")}>Challenge an assumption <ArrowRight size={15} /></a></div>
    </div>
    {(authors.length > 0 || cards.length > 1) && <aside>
      {!!authors.length && <section className="rt-side"><h3>Who said what</h3>
        {authors.map(a => <div key={a.statement} className="rt-speaker">
          <div className="rb-line"><a href={buildUrl("research", "", { view: "authors", author: a.original.authorId })}>{a.original.author}</a>
            <small>{sourceDate(a.original.source)}</small></div>
          <p>{a.original.summary} <Cites refs={[a.statement]} /></p>
          <div className="rb-line"><SourceLink citation={a.original.source} label="Original" />
            <small>Paraphrase</small></div>
          <details><summary>{readings[a.reading]}</summary>
            <p>{a.before}</p><p>{a.after} <Cites refs={a.refs} /></p></details>
        </div>)}
      </section>}
      {cards.length > 1 && <section className="rt-side"><h3>Other questions in this theme</h3>
        {cards.slice(1).map(c => {
          const related = themeForQuestion(analysis, c.id);
          const href = related?.cases[0] === c.id ? themeUrl(related.id) : buildUrl("research", c.id);
          return <a className="rt-question" href={href} key={c.id}>
            <span>{c.question}</span><ArrowUpRight size={15} /></a>;
        })}</section>}
    </aside>}
  </div>;
}

function Forecasts({ theme, call, asOf }: { theme: Theme; call: string | null; asOf: string }) {
  const ordered = [...theme.forecasts].sort((a, b) => Number(b.id === call) - Number(a.id === call));
  return <div>
    <p className="rt-intro">These forecasts track specific public events. A trial opening or a deal closing cannot establish that a treatment works. The percentages do not predict individual patient outcomes.</p>
    <div className="rt-contracts">
      {ordered.map(f => <article key={f.id} className="rt-contract">
        <div className="rb-line"><span className="rb-kicker">OnCo · {f.decision?.result ?? (asOf > f.by ? "Review due" : "Open")}</span><span>By {dateLabel(f.by)}</span></div>
        <div className="rt-prediction"><h3>{f.question}</h3><Probability forecast={f} /></div>
        <p>{f.why} <Cites refs={f.refs} /></p>
        <dl>{(["yes", "no", "unresolved"] as const).map(k => <div key={k}><dt>{k}</dt><dd>{f[k]}</dd></div>)}</dl>
        <p className="rt-source-actions"><a href={f.url} target="_blank" rel="noopener noreferrer">{f.resolver} <ArrowUpRight size={14} /></a>
          <span>Issued {dateLabel(f.issued)}</span></p>
        {f.decision && <p className="rb-note">{dateLabel(f.decision.reviewed)} · {f.decision.reason} <SourceLink citation={f.decision.source} /></p>}
      </article>)}
    </div>
    <h3 className="rt-next">What would change the assessment</h3>
    {theme.milestones.map(m => <section className="rt-watch" key={m.event}><strong>{m.event} <Cites refs={[m.ref]} /></strong>
      <p><b>Stronger</b> · {m.up}</p><p><b>Weaker</b> · {m.down}</p></section>)}
  </div>;
}

function Reader({ views, view, analysis, edition, params }: Props & { views: ThemeView[]; view: ThemeView; params: URLSearchParams }) {
  const { theme: t } = view;
  const roster = analysis.roster?.theme === t.id ? analysis.roster : undefined;
  const sections = [["analysis", "Analysis"], ["timeline", "Timeline"], ["evidence", "Evidence"], ["stress", "Stress test"],
    ...(roster ? [["trials", "Trial audit"]] : []), ["forecasts", "Forecasts"]] as const;
  const part = sections.find(([key]) => key === params.get("part"))?.[0] ?? "analysis";
  const index = views.indexOf(view);
  const next = views[(index + 1) % views.length]!.theme;
  useEffect(() => { window.scrollTo(0, 0); }, [part]);
  return <>
    <div className="rt-meta rt-reader-nav"><a href={themeUrl()}><ChevronLeft size={16} /> All themes</a>
      <select aria-label="Choose a theme" value={t.id} onChange={e => navigate(themeUrl(e.target.value))}>
        {views.map(v => <option key={v.theme.id} value={v.theme.id}>{v.theme.name}</option>)}
      </select>
    </div>
    <article className="rt-reader">
      <ThemeHeading view={view} />
      <div className="rt-parts" role="navigation" aria-label="Analysis sections">
        {sections.map(([key, title]) => <a key={key} href={themeUrl(t.id, key === "analysis" ? undefined : key)}
          aria-current={part === key ? "page" : undefined}>{title}</a>)}
      </div>
      <SourceScope view={view} key={part}>
        {part === "timeline" ? <Timeline view={view} /> : part === "stress" ? <StressTest view={view} /> :
          part === "evidence" ? <EvidenceComparison view={view} /> :
          part === "forecasts" ? <Forecasts theme={t} call={params.get("call")} asOf={edition.asOf} /> :
          part === "trials" && roster ? <TrialAudit table={roster} /> : <Essay view={view} analysis={analysis} />}
        {part === "analysis" && <div className="rt-end"><ForecastSummary theme={t} /></div>}
        <details className="rt-sources">
          <summary>Sources for this theme ({view.sources.size})</summary>
          <p>Dates use the reviewed publication, registry version or search date. A later posting can describe earlier events. Several readings can refer to one study.</p>
          {[...view.sources.values()].map(s => <div key={s.key}><Cites refs={[s.key]} />
            <span><SourceLink citation={s.source} label={s.title} />
              <small>{sourceDate(s.source)} · {s.source.publisher} · {s.source.access.replaceAll("-", " ")}
                {s.reading?.withdrawal && " · Retracted"}</small></span>
          </div>)}
        </details>
      </SourceScope>
    </article>
    <div className="rt-footer"><a href={themeUrl()}>All themes</a><a href={themeUrl(next.id)}>Next · {next.name} <ArrowRight size={15} /></a></div>
  </>;
}

export function Themes({ edition, analysis, id, params, showForecasts }: Props & { id: string; params: URLSearchParams; showForecasts: boolean }) {
  const views = analysis.themes.map(t => readTheme(edition, t));
  if (showForecasts) return <ForecastList views={views} asOf={edition.asOf} />;
  if (!id) return <ThemeIndex views={views} edition={edition} />;
  const view = views.find(v => v.theme.id === id);
  if (!view) return <p>Theme unavailable in this edition. <a href={themeUrl()}>All themes</a></p>;
  return <Reader key={id} edition={edition} analysis={analysis} view={view} views={views} params={params} />;
}
