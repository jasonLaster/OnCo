
/** Public release only. The package cannot import a private journal or corpus module. */
import type { Analysis } from "./themeModel";
export type Citation = { url: string; publisher: string; date: string; period?: string; access: string };
export type Statement = {
  id: string; author: string; authorId: string; reportedBy?: string; source: Citation; summary: string;
  modality: string; form: string; scoring: string; test: string; watch: string;
  claims: { id: string; role: string; text: string; needs?: string[] }[];
  revisions: { source: Citation; summary: string; withdrawn: boolean }[];
};
export type Reading = {
  id: string; group: string; source: Citation; title: string; type: string; finding: string; limitation: string;
  frame?: { kind: string; scope: string; comparison?: string; measure?: string; followUp?: string };
  lines: { target: string; route?: string; relation: string; reason: string; bridge?: { gaps: string[]; warrant: string } }[];
  withdrawal?: Citation;
};
export type Question = {
  id: string; title: string; kind: "bet" | "hypothesis"; topic: string; question: string; scope: string;
  statements: Statement[]; watch: string[]; evidence: Reading[]; related: string[];
  routes: { id: string; name: string }[];
  gates: { id: string; name: string; test: string }[];
  sensitivity?: { group: string; changes: Record<string, string> }[];
  history: { date: string; status: Record<string, string>; forecasts: Record<string, string>; inactive: string[] }[];
};
export type Edition = { hash: string; asOf: string; cards: Question[]; analysis?: Analysis };

export function dayFor(raw: string | null, latest: string) {
  if (!raw || raw > latest || !/^\d{4}-\d\d-\d\d$/.test(raw) || !Number.isFinite(Date.parse(raw))) return latest;
  return new Date(raw).toISOString().startsWith(raw) ? raw : latest;
}

export function atDate(card: Question, day: string) {
  const step = card.history.filter(s => s.date <= day).at(-1);
  const statements = card.statements.filter(s => s.source.date <= day)
    .map(s => ({ ...s, revisions: s.revisions.filter(r => r.source.date <= day) }));
  const targets = new Set([...card.gates, ...statements.flatMap(s => s.claims)].map(t => t.id));
  const evidence = card.evidence.filter(e => e.source.date <= day).map(e => ({
    ...e, lines: e.lines.filter(l => targets.has(l.target)), inactive: !!step?.inactive.includes(e.id),
  })).filter(e => e.lines.length > 0).sort((a, b) => b.source.date.localeCompare(a.source.date));
  const studies = new Set(evidence.filter(e => !e.inactive && e.type !== "Search coverage").map(e => e.group)).size;
  return { ...card, statements, evidence, step, studies };
}

export type Viewed = ReturnType<typeof atDate>;

export function matches(card: Viewed, filters: { author: string; q: string; kind: string; topic: string }) {
  const { author, q, kind, topic } = filters;
  if (kind && card.kind !== kind || topic && card.topic !== topic) return false;
  if (author && !card.statements.some(s => s.authorId === author)) return false;
  const corpus = [card.title, card.question, card.topic, card.scope,
    ...card.statements.flatMap(s => [s.author, s.source.publisher, s.summary, s.test, ...s.claims.map(c => c.text)]),
    ...card.evidence.flatMap(e => [e.title, e.source.publisher, e.finding]),
  ].join(" ").toLowerCase().replace(/\belliot\b/g, "eliot");
  return q.toLowerCase().replace(/\belliot\b/g, "eliot").trim().split(/\s+/).every(word => corpus.includes(word));
}

export function standings(cards: Viewed[]) {
  const people = new Map<string, { name: string; id: string; total: number; met: number; scored: number; pending: number }>();
  for (const card of cards) for (const s of card.statements) {
    const row = people.get(s.authorId) ?? { name: s.author, id: s.authorId, total: 0, met: 0, scored: 0, pending: 0 };
    row.total++;
    const result = card.step?.forecasts[s.id];
    if (s.scoring === "scorable-forecast") {
      if (result === "met" || result === "missed") row.scored++;
      if (result === "met") row.met++;
      if (result === "pending" || result === "overdue-for-review") row.pending++;
    }
    people.set(row.id, row);
  }
  const rows = Array.from(people.values(), row => ({ ...row,
    rate: row.scored ? row.met / row.scored : null, rank: null as number | null,
  })).sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1) || b.scored - a.scored ||
    b.total - a.total || a.name.localeCompare(b.name));
  for (const [i, row] of rows.entries()) {
    const prior = rows[i - 1];
    if (row.rate !== null) row.rank = prior?.rate === row.rate ? prior.rank : i + 1;
  }
  return rows;
}

export function scoreReason(s: Statement, result?: string) {
  if (s.scoring === "factual-check-only") return "Factual check only";
  if (s.scoring === "unscorable-missing-parameters") return "Missing a measurable target";
  if (s.scoring !== "scorable-forecast") return "No fixed scoring rule";
  return (result ?? "unscored").replaceAll("-", " ");
}
