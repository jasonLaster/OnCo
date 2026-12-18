import { atDate, type Citation, type Edition, type Question, type Reading, type Statement } from "./researchModel";
import { buildUrl } from "./router";

export type Passage = { text: string; refs: string[] };
export type Assumption = {
  id: string; name: string; status: "supported" | "open" | "challenged"; needs: string[];
  why: string; consequence: string; refs: string[];
};
export type Forecast = {
  id: string; question: string; probability: number; issued: string; by: string; why: string; refs: string[];
  resolver: string; url: string; yes: string; no: string; unresolved: string;
  decision?: { result: "yes" | "no" | "unresolved"; reviewed: string; reason: string; source: Citation };
};
export type AuthorNote = {
  statement: string; before: string; after: string; refs: string[];
  reading: "early" | "open" | "updated" | "adjacent" | "snapshot" | "narrow";
};
export type Theme = {
  id: string; name: string; stance: "stronger" | "weaker" | "narrow" | "mixed" | "open";
  headline: string; lead: string; cases: string[]; caseFor: Passage; rival: Passage; verdict: Passage; search: Passage;
  comparison?: { earlier: { ref: string; text: string }; later: { ref: string; text: string }; conclusion: Passage };
  events: { ref: string; kind: "for" | "against" | "boundary" | "voice" | "revision" | "withdrawn"; change: string }[];
  authors: AuthorNote[]; assumptions: Assumption[]; forecasts: Forecast[];
  milestones: { event: string; ref: string; up: string; down: string }[];
};
export type Roster = {
  theme: string; ref: string; asOf: string;
  issuers: { id: string; name: string; lead: string; filing: string }[];
  rows: { nct: string; sponsor: string; product: string; date: string; enrolling: boolean; firstResult?: string }[];
};
export type Analysis = { themes: Theme[]; roster?: Roster };
export type ResearchSource = {
  key: string; number: number; title: string; source: Citation; card: Question;
  body: string; caveat?: string; reading?: Reading; statement?: Statement;
};
export const stances = {
  stronger: "Stronger case", weaker: "Weaker case", narrow: "Narrow support", mixed: "Mixed evidence", open: "Open question",
};
export const readings = {
  early: "Ahead of the result", narrow: "Scope matters", updated: "Author update",
  adjacent: "Related claim", snapshot: "Factual check", open: "Still open",
};
export const themeUrl = (id = "", part?: string, params?: Record<string, string | undefined>) =>
  buildUrl("research", id, { view: "themes", part, ...params });

export function researchView(edition: Edition, id: string, params: URLSearchParams) {
  const explicit = params.get("view");
  if (explicit === "authors") return "authors";
  if (!edition.analysis) return "questions";
  if (explicit === "themes" || explicit === "forecasts") return explicit;
  // Old links that selected a question, author, cutoff or search still mean the original board.
  if (id || explicit === "questions" || ["on", "q", "kind", "topic", "author"].some(k => params.has(k))) return "questions";
  return "themes";
}

export function readTheme(edition: Edition, theme: Theme) {
  const cards = theme.cases.flatMap(k => edition.cards.filter(c => c.id === k));
  const sources = new Map<string, ResearchSource>();
  function add(s: Omit<ResearchSource, "number">) {
    if (!sources.has(s.key)) sources.set(s.key, { ...s, number: sources.size + 1 });
  }
  for (const card of cards) {
    for (const s of card.statements) {
      add({ card, key: s.id, title: s.author, source: s.source, body: s.summary, statement: s });
      s.revisions.forEach((r, i) => add({ card, key: s.id + "-revision-" + (i + 1),
        title: s.author + " · " + (r.withdrawn ? "Withdrawal" : "Update"), source: r.source, body: r.summary }));
    }
    for (const e of card.evidence) {
      add({ card, key: e.id, title: e.title, source: e.source, body: e.finding, caveat: e.limitation, reading: e });
      if (e.withdrawal) add({ card, key: e.id + "-withdrawal", title: "Retraction notice",
        source: e.withdrawal, body: "Withdrawn by the publisher. Excluded from the current evidence.", caveat: e.title });
    }
  }
  const events = theme.events.map(e => ({ ...e, origin: sources.get(e.ref)! }))
    .sort((a, b) => a.origin.source.date.localeCompare(b.origin.source.date));
  const authors = theme.authors.map(a => {
    const { statement: original, card } = sources.get(a.statement)!;
    const first = atDate(card, original!.source.date);
    // Attribution is narrower than the surrounding editorial argument. Keep proposed
    // tests and assumptions off the author's record even when they share a question.
    const claims = original!.claims.filter(c => c.role === "attributed").map(c => ({
      id: c.id, text: c.text, then: first.step?.status[c.id], now: card.history.at(-1)?.status[c.id],
    }));
    return { ...a, original: original!, card: card.id, claims };
  });
  type Family = { group: string; reports: Reading[]; changes: {
    card: Question; target: string; label: string; before: string; after: string;
  }[] };
  const groups = new Map<string, Family>();
  for (const card of cards) for (const r of card.sensitivity ?? []) {
    const group: Family = groups.get(r.group) ?? { group: r.group, reports: [], changes: [] };
    for (const e of card.evidence) {
      if (e.group === r.group && !card.history.at(-1)?.inactive.includes(e.id) &&
          !group.reports.some(x => x.id === e.id)) group.reports.push(e);
    }
    for (const [target, after] of Object.entries(r.changes)) {
      const claim = card.statements.flatMap(s => s.claims).find(c => c.id === target);
      const gate = card.gates.find(g => card.routes.some(v => g.id + "-via-" + v.id === target));
      const route = card.routes.find(v => gate && gate.id + "-via-" + v.id === target);
      group.changes.push({ card, target, label: claim?.text ?? [gate?.name, route?.name].filter(Boolean).join(" · "),
        before: card.history.at(-1)!.status[target]!, after });
    }
    groups.set(r.group, group);
  }
  const families = [...groups.values()].sort((a, b) => b.changes.length - a.changes.length);
  // The editor orders cases with the main question first. The release validator
  // requires a nonempty list of known IDs, independent of the edition’s card order.
  return { asOf: edition.asOf, primary: cards[0]!, cards, theme, events, sources, families, authors,
    names: [...new Set(authors.map(a => a.original.author))] };
}
export type ThemeView = ReturnType<typeof readTheme>;

// One observation can address several questions. Keep all of its links under one
// reading, then group readings of the same study, dataset or transaction together.
export function evidenceGroups(cards: Question[]) {
  type Link = { question: Question; line: Reading["lines"][number]; target: string };
  type Report = { reading: Reading; links: Link[]; inactive: boolean };
  const groups = new Map<string, Map<string, Report>>();
  for (const c of cards) {
    const targets = [...c.gates.map(g => ({ id: g.id, text: g.name })), ...c.statements.flatMap(s => s.claims)];
    for (const e of c.evidence) {
      const family = groups.get(e.group) ?? new Map<string, Report>();
      const report: Report = family.get(e.id) ?? { reading: e, links: [],
        inactive: !!e.withdrawal || !!c.history.at(-1)?.inactive.includes(e.id) };
      for (const line of e.lines) {
        const target = targets.find(t => t.id === line.target)!.text;
        const route = c.routes.find(r => r.id === line.route);
        report.links.push({ question: c, line, target: route ? target + " · " + route.name : target });
      }
      family.set(e.id, report);
      groups.set(e.group, family);
    }
  }
  return [...groups].map(([group, items]) => {
    const reports = [...items.values()].sort((a, b) => b.reading.source.date.localeCompare(a.reading.source.date));
    const active = reports.filter(r => !r.inactive && r.reading.type !== "Search coverage");
    const relationships = new Set(active.flatMap(r => r.links.map(l => l.line.relation)));
    return { group, reports, relationships, active: !!active.length, date: reports[0]!.reading.source.date };
  }).sort((a, b) => b.date.localeCompare(a.date));
}

// Prerequisites are topologically ordered. The graph is conjunctive within each step.
// This is a hypothetical failure, never an edit to the underlying evidence or forecast.
export function consequences(steps: Assumption[], failure: string) {
  const lost = new Set<string>();
  for (const step of steps) {
    if (step.id === failure || step.needs.some(key => lost.has(key))) lost.add(step.id);
  }
  return steps.filter(s => lost.has(s.id) && s.id !== failure);
}

export function filterRoster(table: Roster, enrolling: boolean, exclude: string) {
  const rows = table.rows.filter(r => (!enrolling || r.enrolling) && r.sponsor !== exclude);
  const sponsors = table.issuers.map(s => ({ ...s, count: rows.filter(r => r.sponsor === s.id).length }))
    .filter(s => s.count).sort((a, b) => b.count - a.count);
  return { rows, sponsors, products: new Set(rows.map(r => r.product)).size, posted: rows.filter(r => r.firstResult).length };
}

// Average squared probability error. An unresolved decision never counts as a miss.
export function forecastScore(forecasts: Forecast[]) {
  const errors = forecasts.flatMap(({ probability, decision }) => {
    if (!decision || decision.result === "unresolved") return [];
    return [(probability / 100 - (decision.result === "yes" ? 1 : 0)) ** 2];
  });
  return { count: errors.length, score: errors.length ? errors.reduce((a, b) => a + b, 0) / errors.length : null };
}
