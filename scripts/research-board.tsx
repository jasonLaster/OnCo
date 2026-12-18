// Offline editorial reader. The only input is a validated snapshot of the two private Convex books.
import { createRoot } from "react-dom/client";
import { useState, type ReactNode } from "react";
import { routeFor } from "../src/lib/kinds";
import { researchAsOf, type ReplayMode, type ResearchView, type Standing } from "../src/lib/reasoning/research";
import { endOfPeriod, sourceOf } from "../src/lib/reasoning/research-events";
import type { Bet, Hypothesis, Observation, ResearchRow, ResearchSource } from "../src/lib/reasoning/research-schema";

type Snapshot = { editorial: ResearchRow[]; sandbox: ResearchRow[]; generated: string };
type Statement = ResearchView["statements"][number];
type Selection = { caseId: string; title: string; names: string[]; bet?: ResearchView["bets"][number]; items: Statement[] };
type Book = "editorial" | "sandbox";
const snapshot: Snapshot = JSON.parse(document.getElementById("snapshot")!.textContent!);
const latest = snapshot.generated.slice(0, 10);
const words = (s: string) => s.replaceAll("-", " ");
const calendar = (date?: string | null) => date && date.length >= 10 ?
  new Date(date).toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "UTC" }) : date ?? "Date unknown";
const dayOf = (value: string) => new Date(endOfPeriod(value)).toISOString().slice(0, 10);
const heading = (title: string) => title.replaceAll("-", "‑");
const dimensions = { technical: "Feasibility", "clinical-efficacy": "Clinical benefit", "clinical-safety": "Safety",
  "manufacturing-access": "Access & production", "commercial-adoption": "Commercial backing" };
const label = { supported: "Supported in scope", contradicted: "Contradicted in scope", contested: "Contested",
  indirect: "Indirect", open: "Open", untested: "Untested", cleared: "Cleared", stopped: "Stopped", varies: "Varies by product" };

function Icon({ name }: { name: "book" | "board" | "arrow" | "next" | "lock" | "time" | "back" }) {
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={{
      book: "M4 3h15v18H4zM8 3v18m3-13h5m-5 4h4", board: "M3 20h18M5 16V9h4v7m1-10V4h4v12m2 0V11h4v5",
      arrow: "M6 18 18 6M7 6h11v11", next: "m9 6 6 6-6 6", lock: "M6 10h12v11H6zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3",
      time: "M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9M12 7v5l3 2", back: "m10 5-7 7 7 7M3 12h18",
    }[name]} /></svg>;
}
function Out({ url, children }: { url: string; children: ReactNode }) {
  return <a target="_blank" rel="noopener noreferrer" href={url}>{children}<Icon name="arrow" /></a>;
}
function Badge({ value }: { value: Standing }) {
  return <span className={"standing " + value}><i />{label[value]}</span>;
}
function choices(view: ResearchView) {
  const groups = new Map<string, Selection>();
  for (const entry of view.bets) groups.set(entry.bet.id, { caseId: entry.bet.id, title: entry.bet.title, names: [], bet: entry, items: [] });
  for (const item of view.statements) {
    const h = item.hypothesis;
    const group: Selection = groups.get(h.caseId) ?? { caseId: h.caseId, title: h.title, names: [], items: [] };
    group.items.push(item);
    if (!group.names.includes(h.attribution.speaker.name)) group.names.push(h.attribution.speaker.name);
    groups.set(h.caseId, group);
  }
  return [...groups.values()];
}
function Source({ source: s, knownAt, quotation = false }: { source: ResearchSource; knownAt: string; quotation?: boolean }) {
  return <details className="source"><summary>Source &amp; dates</summary>
    <Out url={s.url}>{s.title}</Out>
    {!quotation && <blockquote>{s.span}</blockquote>}
    <dl>
      <dt>Source</dt><dd>{s.publisher} · {s.location}</dd>
      <dt>Access</dt><dd>{words(s.access)} · {words(s.method)}</dd>
      <dt>Checked by</dt><dd>{s.verifier}</dd>
      <dt>Published</dt><dd>{s.published ?? "Unknown"}{s.localDay && " · " + s.localDay + " locally"}</dd>
      <dt>Captured</dt><dd>{s.fetchedAt}</dd><dt>Reviewed</dt><dd>{knownAt}</dd>
      <dt>Source SHA-256</dt><dd className="digest">{s.artifactSha256}</dd>
      <dt>Span SHA-256</dt><dd className="digest">{s.spanSha256}</dd>
    </dl>
  </details>;
}
function References({ list }: { list: Bet["refs"] }) {
  return list.length > 0 ? <section className="refs"><h3>Related OnCo records</h3>
    {list.map(r => <Out key={r.id} url={"https://onco.cc" + routeFor(r)}>{r.name}</Out>)}</section> : null;
}
function designFacts(o: Observation) {
  const d = o.design;
  switch (d.kind) {
    case "clinical": return [d.phase, words(d.design), d.population, d.endpoint, d.analysis, d.timeOrigin, d.followUp].join(" · ");
    case "preclinical": return [d.host, d.model, d.readout].join(" · ");
    case "benchmark": return [d.evaluation, d.comparator, d.metric].join(" · ");
    case "capital": return d.parties + " · " + words(d.status);
    case "search": return [d.query, d.hits + " matches", d.pages + " pages", words(d.coverage)].join(" · ");
    case "inventory": return d.universe + " · " + d.unit;
    case "regulatory": return d.authority + " · " + d.decision;
    case "manufacturing": return d.method + " · " + d.population;
  }
}
type Review = {
  view: ResearchView; date: string; known: Map<string, string>; jump: (d: string) => void;
  omitted?: string; toggleBridge: (id: string) => void; mode: ReplayMode;
  history: Map<string, string[]>;
};

// A paper can predate the statement it checks. Count it in the opening view of that
// statement, and leave its own date untouched in the source drawer.
function caseHistory(selection: Selection, { view, known, mode }: Pick<Review, "view" | "known" | "mode">) {
  const history = new Map<string, string[]>();
  const earliest = new Map<string, string>();
  const add = (n: ResearchRow["node"], text: string, floor = "") => {
    const source = sourceOf(n);
    const when = mode === "edition" ? known.get(n.id) : source?.published;
    const day = [when ? dayOf(when) : "", floor].sort().at(-1)!;
    earliest.set(n.id, day);
    if (day) history.set(day, [...(history.get(day) ?? []), text]);
  };
  const roots = selection.bet ? [selection.bet.bet] : selection.items.map(s => s.hypothesis);
  for (const root of roots) {
    add(root, root.kind === "bet" ? root.question : root.attribution.speaker.name + " · " + root.statement);
    for (const c of root.kind === "bet" ? root.gates : root.claims) earliest.set(c.id, earliest.get(root.id)!);
  }
  for (const o of view.observations) {
    const start = o.lines.map(l => earliest.get(l.target)).filter(d => d !== undefined).sort()[0];
    if (start !== undefined) add(o, o.finding, start);
  }
  for (const update of view.updates) if (earliest.has(update.target)) add(update, update.note, earliest.get(update.target));
  return new Map([...history].sort(([a], [b]) => a.localeCompare(b)));
}

function History({ review: { history, jump, date, mode } }: { review: Review }) {
  if (history.size < 2) return null;
  return <details className="history">
    <summary><Icon name="time" /> Replay changes · {history.size} dates</summary>
    <p className="fine">{mode === "public" ? "Dates show when each item first applies to this question using public sources. Editorial notes appear on review." :
      "Dates show when editors added each item. Earlier publications keep their original dates in the source details."}</p>
    {[...history].map(([day, notes]) => <div className="event" key={day}>
      <button aria-pressed={day === date} onClick={() => jump(day)}>{calendar(day)}</button>
      <div>{notes.map((text, i) => <p key={i}>{text}</p>)}</div>
    </div>)}
  </details>;
}
function Evidence({ list, review }: { list: Observation[]; review: Review }) {
  const { view, known, jump, mode, omitted, toggleBridge } = review;
  const groups = new Set(list.filter(o => !view.inactive.has(o.id) && o.design.kind !== "search").map(o => o.group));
  const eventDate = (o: Observation) => mode === "public" ? o.source.published : known.get(o.id);
  const ordered = [...list].sort((a, b) => endOfPeriod(eventDate(b)!) - endOfPeriod(eventDate(a)!));
  return <section className="evidence">
    <div className="section-head"><h2>Evidence history</h2><small>{groups.size} active {groups.size === 1 ? "source family" : "source families"}</small></div>
    {!list.length && <p className="hint">No independent evidence in this view. The original statement records who made the claim.</p>}
    {ordered.map(o => {
      const date = eventDate(o);
      return <article className="record" key={o.id}>
        <div className="stamp">{date && date.length >= 10 && review.history.has(date.slice(0, 10)) ?
          <button onClick={() => jump(date.slice(0, 10))} title="Show the record at this date">{calendar(date)}</button> : calendar(date)}
          <span>{words(o.design.kind)}{view.inactive.has(o.id) && " · historical"}</span></div>
        <div><div className="byline">{o.source.publisher}{o.effective && <span>Event · {calendar(o.effective)}</span>}</div>
          <p>{o.finding}</p><p className="limit">{o.limitation}</p>
          {view.updates.filter(u => u.action === "evidence-withdrawn" && u.target === o.id).map(u => u.action === "evidence-withdrawn" &&
            <div key={u.id} className="note"><b>Evidence withdrawn</b><p>{u.note}</p><Source source={u.source} knownAt={known.get(u.id)!} /></div>)}
          <details className="basis"><summary>How it bears on the argument</summary>
            <p className="fine">{designFacts(o)}</p>
            {o.lines.map(link => <p key={link.target + link.route}><b>{words(link.relation)} · </b>{link.reason}
              {link.bridge && <> {link.bridge.warrant} <span className="fine">Gaps include {link.bridge.gaps.join(", ")}.</span></>}</p>)}
            {o.lines.some(l => l.bridge) && <button className="inline-action" aria-pressed={omitted === o.id}
              onClick={() => toggleBridge(o.id)}>{omitted === o.id ? "Restore this assumption" : "Test without this assumption"}</button>}
          </details>
          <Source source={o.source} knownAt={known.get(o.id)!} />
        </div>
      </article>;
    })}
  </section>;
}
function BetView({ entry: { bet, routes, status }, review }: { entry: ResearchView["bets"][number]; review: Review }) {
  const [selected, select] = useState<string>();
  const pairs = routes.flatMap(r => r.gates.map(g => ({ r, g, key: r.id + "/" + g.id })));
  const current = pairs.find(p => p.key === selected);
  const list = review.view.observations.filter(o => o.lines.some(l => routes.some(r => r.id === l.route) &&
    (!current || (current.r.id === l.route && current.g.id === l.target))));
  return <>
    <div className="eyebrow">Research bet <span>·</span> {words(status)}</div>
    <h1>{heading(bet.title)}</h1><p className="lead">{bet.question}</p>
    <div className="sub">{bet.owner.role === "editorial" ? bet.owner.name : bet.owner.attribution.speaker.name}</div>
    {bet.owner.role === "attributed" && <Source source={bet.owner.attribution.source} knownAt={review.known.get(bet.id)!} />}
    <History review={review} />
    <section>
      <div className="section-head"><h2>What has to hold</h2><small>Choose a cell to see its evidence</small></div>
      <div className="matrix"><table>
        <thead><tr><th scope="col">Required test</th>{routes.map(r => <th scope="col" key={r.id} id={r.id}>{r.name}</th>)}</tr></thead>
        <tbody>{bet.gates.map((g, index) => <tr key={g.id}><th scope="row" id={g.id}>{dimensions[g.dimension]}</th>
          {routes.map(r => {
            const gate = r.gates[index], key = r.id + "/" + g.id;
            const related = gate.lines.some(e => e.link.relation === "context");
            return <td key={key}><button aria-pressed={current?.key === key}
              id={key} aria-labelledby={[key, r.id, g.id].join(" ")}
              onClick={() => select(current?.key === key ? undefined : key)}><Badge value={gate.status} />
              {related && <span className="context"> Related data</span>}</button></td>;
          })}</tr>)}</tbody>
      </table></div>
      {current ? <div className="focus">
        <button className="inline-action" onClick={() => select(undefined)}>Show all evidence</button>
        <strong>{current.r.name} · {dimensions[current.g.dimension]}</strong>
        <p>{current.g.test}</p>
        {current.g.lines.map(({ link, observation }) => <p key={observation.id}>{link.reason}</p>)}
        {!current.g.lines.length && <p>No active observation answers this test.</p>}
        {current.g.byProduct.map(p => <p key={p.product}>{p.product} · {label[p.status]}</p>)}
      </div> : <p className="hint">{bet.scope} Indirect evidence offers a reason to investigate. It cannot clear a test.</p>}
      <details className="watch"><summary>What would change the assessment</summary>
        <ul>{bet.watch.map(w => <li key={w}>{w}</li>)}</ul></details>
    </section>
    <Evidence list={list} review={review} /><References list={bet.refs} />
  </>;
}

function scoreReason(h: Hypothesis) {
  if (h.scorability === "factual-check-only") return "Factual check only";
  if (h.modality === "hypothetical") return "Hypothetical scenario";
  if (h.scorability === "unscorable-missing-parameters") return "Incomplete criteria";
  if (h.scorability === "unscorable-unbounded") return "No fixed deadline";
  return "Original timed forecast";
}
function Statements({ group, review }: { group: Selection; review: Review }) {
  const first = group.items[0].hypothesis;
  const ids = new Set(group.items.flatMap(h => h.atoms.map(c => c.id)));
  const list = review.view.observations.filter(o => o.lines.some(l => ids.has(l.target)));
  const sources = group.items.flatMap(h => h.hypothesis.refs);
  return <>
    <div className="eyebrow">Hypothesis <span>·</span> {group.items.length === 1 ? "1 statement" : group.items.length + " statements"}</div>
    <h1>{heading(first.title)}</h1><p className="lead">{first.scope}</p>
    <History review={review} />
    {group.items.map(({ hypothesis: h, atoms, changes, forecast, successor }) => {
      const { speaker, reportedBy, source } = h.attribution;
      return <section key={h.id} className="statement">
        <div className="author"><h2>{speaker.name}</h2>
          {reportedBy && <span>Reported by {reportedBy.name}</span>}<span>{calendar(source.published)}</span></div>
        <blockquote>{source.span}</blockquote>
        <div className="byline"><span>{words(h.speechAct)} · {h.modality}</span><span>{scoreReason(h)} · {words(forecast)}</span></div>
        <Source source={source} knownAt={review.known.get(h.id)!} quotation />
        <p className="explanation">{h.statement}</p>
        {successor && <p className="note">A later version follows. The original statement remains on record.</p>}
        <div className="atoms">{atoms.map(c => <div className="atom" key={c.id}>
          <div><small>{words(c.role)}</small><p>{c.statement}</p></div>
          <Badge value={c.status} />
          {c.missing.length > 0 && <small>Open premise · {atoms.find(a => a.id === c.missing[0])?.statement}</small>}
          {c.links.length > 0 && <details className="basis"><summary>Why this standing</summary>
            {c.links.map(({ observation: o, link }) => <p key={o.id}>{link.reason} <Out url={o.source.url}>{o.source.publisher}</Out></p>)}</details>}
        </div>)}</div>
        {changes.map(u => <div className="note" key={u.id}>
          <b>{words(u.action)} · {calendar(sourceOf(u)?.published ?? review.known.get(u.id))}</b>
          {"attribution" in u && <><blockquote>{u.attribution.source.span}</blockquote>
            <Source source={u.attribution.source} knownAt={review.known.get(u.id)!} quotation /></>}
          <p>{u.note}</p>
          {u.action === "adjudicated" && <p className="fine">Reviewed by {u.reviewer.name}</p>}</div>)}
        <div className="next"><div><h3>How to test it</h3><p>{h.test}</p></div>
          <div><h3>What would change it</h3><p>{h.trigger}</p></div></div>
      </section>;
    })}
    <Evidence list={list} review={review} /><References list={[...new Map(sources.map(r => [r.id, r])).values()]} />
  </>;
}

function Leaderboard({ current, visit, book, choose }: { current: ResearchView; visit: (id: string) => void; book: Book; choose: (b: Book) => void }) {
  const rounds = [...new Set(snapshot.sandbox.filter(r => r.node.kind === "update" && r.node.action === "adjudicated").map(r => r.knownAt.slice(0, 10)))].sort();
  const [round, setRound] = useState(rounds.length);
  const [selected, select] = useState("");
  const sample = book === "sandbox";
  const cut = round === rounds.length ? snapshot.sandbox.map(r => r.knownAt).sort().at(-1) : rounds[round - 1];
  const view = sample ? researchAsOf(snapshot.sandbox, cut ?? latest, "edition") : current;
  const scores = view.leaderboard;
  const active = scores.find(r => r.id === selected) ?? scores[0];
  const totals = scores.reduce((n, r) => n + r.total, 0);
  const forecasts = view.statements.filter(s => active?.ids.includes(s.hypothesis.id));
  return <div className="rank">
    <div className="section-head"><div><div className="eyebrow">Forecasts</div><h1>Leaderboard</h1></div>
      <div className="segment">{(["editorial", "sandbox"] as const).map(v =>
        <button key={v} disabled={!snapshot[v].length} aria-pressed={v === book} onClick={() => { choose(v); select(""); }}>
          {v === "editorial" ? "Named authors" : "Fictional demo"}</button>)}</div></div>
    <p className="lead">Only original predictions with a fixed deadline, measurable outcome and independent review count toward a rank.</p>
    {sample ? <div className="practice"><div><b>Practice round</b><p>These fictional forecasters predict library releases. Their results stay separate.</p></div>
      <div className="segment">{rounds.map((_, i) => <button key={i} aria-pressed={i + 1 === round} onClick={() => setRound(i + 1)}>Round {i + 1}</button>)}</div></div> :
      !totals && <div className="practice"><div><b>No resolved forecasts in this view</b>
        <p>A dated factual claim or an open-ended hypothesis earns no score.</p></div>
        {rounds.length > 0 && <button className="action" onClick={() => { choose("sandbox"); select(""); }}>Try the demo <Icon name="next" /></button>}</div>}
    {scores.length > 0 && <div className="scores">
      <div className="score columns"><span>Rank</span><span>{sample ? "Alias" : "Speaker"}</span>
        <span>Met / scored</span><span>Hit rate</span><span className="wide">{sample ? "Awaiting outcome or review" : "Scoring status"}</span></div>
      {scores.map(r => {
        const item = view.statements.find(s => s.hypothesis.id === r.ids[0])!;
        return <button key={r.id} className="score" aria-pressed={r.id === active.id} onClick={() => select(r.id)}>
          <span>{r.rank ?? "—"}</span><span className="alias"><b>{r.name}</b></span>
          <span className="numeric">{r.total ? r.met + " / " + r.total : "—"}</span>
          <span className="rate">{r.rate !== null ? <><span className="bar"><i style={{ width: r.rate * 100 + "%" }} /></span>{Math.round(r.rate * 100)}%</> : "Unranked"}</span>
          <span className="wide">{r.pending + r.unresolved ? r.pending + " pending · " + r.unresolved + " for review" :
            r.total ? "Reviewed" : r.unscored > 1 ? r.unscored + " unscored statements" : scoreReason(item.hypothesis)}</span>
        </button>;
      })}
    </div>}
    {active && <section className="score-details"><h2>{active.name}</h2>
      {forecasts.map(({ hypothesis: h, forecast, changes }) => <article className="forecast" key={h.id}>
        <div><small>{calendar(h.attribution.source.published)} · {scoreReason(h)}</small>
          <p>{sample ? h.statement : h.title}</p>
          {h.contract && <p className="fine">{changes.find(u => u.action === "adjudicated")?.note ?? "No independent result reviewed yet."}</p>}</div>
        {sample ? <span className={"outcome " + forecast}>{words(forecast)}</span> :
          <button className="inline-action" onClick={() => visit(h.caseId)}>See argument <Icon name="arrow" /></button>}
      </article>)}
    </section>}
    <p className="hint">Hit rate is the share of scored predictions that were met. Ties share rank. Pending and unresolved calls stay out of the denominator. Scores never change the evidence for a claim.</p>
  </div>;
}

function Board() {
  const [tab, setTab] = useState<"arguments" | "leaderboard">(snapshot.editorial.length ? "arguments" : "leaderboard");
  const [book, choose] = useState<Book>(snapshot.editorial.length ? "editorial" : "sandbox");
  const [mode, setMode] = useState<ReplayMode>("public");
  const [date, setDate] = useState(latest);
  const [selected, select] = useState("");
  const [query, setQuery] = useState("");
  const [omitted, omit] = useState<string>();
  const view = researchAsOf(snapshot.editorial, date, mode, { omitBridgeFrom: omitted });
  const normalize = (s: string) => s.toLowerCase().replace(/\belliot\b/g, "eliot");
  const terms = normalize(query.trim()).split(/\s+/);
  const entries = choices(view).filter(e => {
    const text = normalize([e.title, ...e.names, e.bet?.bet.question, ...e.items.map(i => i.hypothesis.statement)].join(" "));
    return terms.every(t => text.includes(t));
  });
  const current = selected ? entries.find(e => e.caseId === selected) : entries[0];
  const known = new Map(snapshot.editorial.map(r => [r.node.id, r.knownAt]));
  function jump(day: string) { if (/^\d{4}-\d\d-\d\d$/.test(day)) { setDate(day > latest ? latest : day); omit(undefined); } }
  function visit(id: string) {
    if (tab === "leaderboard") setQuery("");
    select(id); setTab("arguments"); omit(undefined); window.scrollTo(0, 0);
  }
  const history = current ? caseHistory(current, { view, known, mode }) : new Map<string, string[]>();
  const review: Review = { view, date, known, jump, omitted, mode, history, toggleBridge: id => omit(omitted === id ? undefined : id) };
  const previous = [...history.keys()].filter(d => d < date).at(-1);
  return <main>
    <header><div className="brand"><svg aria-hidden="true" width="30" height="30" viewBox="0 0 32 32">
      <path d="M7 8 17 5 26 15 17 26 6 21Z M7 8 17 26 17 5 6 21 26 15Z" stroke="currentColor" strokeWidth="1.4" fill="none" />
      {[[7,8],[17,5],[26,15],[17,26],[6,21]].map(([cx,cy]) => <circle key={cx + "" + cy} cx={cx} cy={cy} r="3.5" fill="currentColor" />)}
    </svg>OnCo <span>Research</span></div>
      <nav aria-label="Workspace"><button aria-pressed={tab === "arguments"} onClick={() => setTab("arguments")}><Icon name="book" />Arguments</button>
        <button aria-pressed={tab === "leaderboard"} onClick={() => { setTab("leaderboard"); omit(undefined); }}><Icon name="board" />Leaderboard</button></nav>
      <small className="private"><Icon name="lock" /> Private review</small>
    </header>
    {snapshot.editorial.length > 0 && (tab === "arguments" || book === "editorial") && <div className="period">
      <div className="segment"><button aria-pressed={mode === "public"} onClick={() => { setMode("public"); omit(undefined); }}>Public sources</button>
        <button aria-pressed={mode === "edition"} onClick={() => { setMode("edition"); omit(undefined); }}>As reviewed</button></div>
      <span className="fine">{mode === "public" ? "Today’s questions with sources public by this date" : "Only records the editors had admitted by this date"}</span>
      <div className="date"><label>As of <input type="date" value={date} max={latest} aria-label="As of, UTC" onChange={e => jump(e.target.value)} /></label>
        {tab === "arguments" && <button disabled={!previous} onClick={() => previous && jump(previous)} aria-label="Previous change in this argument" title="Previous change in this argument"><Icon name="back" /></button>}
        <button disabled={date === latest} onClick={() => jump(latest)}>Latest</button></div>
    </div>}
    {tab === "leaderboard" ? <Leaderboard current={view} visit={visit} book={book} choose={choose} /> :
      <div className="layout">
        <aside>
          <input type="search" aria-label="Find arguments or authors" placeholder="Find arguments or authors"
            value={query} onChange={e => { setQuery(e.target.value); select(""); omit(undefined); }} />
          <div className="picker"><label>Viewing <select value={current?.caseId ?? ""} onChange={e => visit(e.target.value)}>
          {!current && <option value="">Choose an argument</option>}
          {entries.map(c => <option key={c.caseId} value={c.caseId}>{c.title}</option>)}</select></label></div>
          <div className="cases">{[true, false].map(isBet => {
            const list = entries.filter(c => Boolean(c.bet) === isBet);
            return list.length ? <section key={String(isBet)}><h3>{isBet ? "Bets" : "Hypotheses"} <span>{list.length}</span></h3>
              {list.map(c => <button key={c.caseId} aria-pressed={c.caseId === current?.caseId} onClick={() => visit(c.caseId)}>
                <b>{c.title}</b><small>{c.bet ? c.bet.routes.length + (c.bet.routes.length === 1 ? " route · " : " routes · ") + c.bet.bet.gates.length + " tests" : c.names.join(" · ")}</small>
              </button>)}</section> : null;
          })}</div>
        </aside>
        <div className="detail" key={current?.caseId}>
          {omitted && <div className="notice" role="status"><span>What if the assumption fails? The source stays on record.</span><button onClick={() => omit(undefined)}>Reset</button></div>}
          {current?.bet ? <BetView entry={current.bet} review={review} /> : current ?
            <Statements group={current} review={review} /> : query && !entries.length ? <div><h1>No matching arguments</h1>
              <button className="action" onClick={() => { setQuery(""); select(""); }}>Clear search</button></div> :
            <div><h1>{entries.length ? "This argument isn’t visible yet" : "No entries at this date"}</h1>
              <p>Choose a later date or another argument. Public sources can also reconstruct an earlier record.</p>
              <button className="action" onClick={() => jump(latest)}>Return to latest</button></div>}
        </div>
      </div>}
    <footer><span>Private Convex snapshot · {calendar(latest)} UTC</span><span>Research tracking only. Clinical decision tools are separate.</span></footer>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Board />);
