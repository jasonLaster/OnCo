
import { z } from "zod";
import { checkResearchBook, validateResearch } from "../../../src/lib/reasoning/research-admission";
import { researchAsOf, type ResearchView } from "../../../src/lib/reasoning/research";
import { type ResearchRelease, ResearchReleaseSchema, releaseDay } from "../../../src/lib/reasoning/research-release";
import { sourceOf, type Hypothesis, type Observation, type ResearchRow, type ResearchSource } from "../../../src/lib/reasoning/research-schema";

const planSchema = z.record(z.string().startsWith("research:"), z.strictObject({
  question: z.string().min(1), topic: z.string().min(1), related: z.array(z.string()).optional(),
  scope: z.string().min(1).optional(),
  revisions: z.record(z.string().startsWith("research:"), z.string().min(1)).optional(),
}));
const short = (id: string) => id.replace(/^research:/, "");
const dimensions = { technical: "Feasibility", "clinical-efficacy": "Clinical benefit", "clinical-safety": "Safety",
  "manufacturing-access": "Access & production", "commercial-adoption": "Commercial backing" };
const cite = (s: ResearchSource) => ({ url: s.url, date: releaseDay(s.published), publisher: s.publisher, access: s.access });
type Card = ResearchRelease["cards"][number];

function describe(o: Observation) {
  const d = o.design;
  if (d.kind === "clinical") return [d.design.replaceAll("-", " "), d.phase, d.population].join(" · ");
  if (d.kind === "preclinical") return "Preclinical · " + d.model;
  if (d.kind === "capital") return "Commercial agreement · " + d.status;
  if (d.kind === "search") return "Search coverage";
  return d.kind;
}

function paraphrase(h: Hypothesis, view: ResearchView, revisions: Record<string, string> = {}): Card["statements"][number] {
  const { speaker, reportedBy, source } = h.attribution;
  const updates = view.updates.flatMap(u => {
    if (u.target !== h.id || !("attribution" in u)) return [];
    // A correction must accompany the original. Never turn a private review note into public copy.
    if (!revisions[u.id]) throw Error("Missing public paraphrase of " + u.id);
    return [{ source: cite(u.attribution.source), summary: revisions[u.id], withdrawn: u.action === "author-retracted" }];
  });
  if (updates.length !== Object.keys(revisions).length) throw Error("Unmatched author update for " + h.id);
  return {
    id: short(h.id), author: speaker.name, authorId: speaker.id, ...(reportedBy && { reportedBy: reportedBy.name }),
    source: cite(source), summary: h.statement, modality: h.modality, form: h.speechAct,
    scoring: h.scorability, test: h.test, watch: h.trigger,
    claims: h.claims.map(c => ({ id: short(c.id), role: c.role, text: c.statement })),
    revisions: updates,
  };
}

/** Include only explicitly selected roots and evidence connected to them. Related links in
 * the private plan use root IDs. A newly admitted statement never joins the release by default. */
export function prepareRelease(rows: ResearchRow[], input: unknown, asOf: string): ResearchRelease {
  const plan = planSchema.parse(input);
  const nodes = validateResearch(rows);
  for (const node of nodes) checkResearchBook(node, "editorial");
  const latest = researchAsOf(rows, asOf, "public");
  const roots = [...latest.bets.map(b => b.bet), ...latest.statements.map(s => s.hypothesis)];
  const selected = Object.keys(plan).map(id => {
    const root = roots.find(r => r.id === id);
    if (!root) throw Error("No matching public root " + id);
    if (root.kind === "bet" && root.owner.role !== "editorial") throw Error("An attributed bet needs a reviewed paraphrase");
    return root;
  });
  const caseId = (r: (typeof selected)[number]) => r.kind === "bet" ? r.id : r.caseId;
  const history = new Map<string, ResearchView>();
  function replay(day: string) {
    if (!history.has(day)) history.set(day, researchAsOf(rows, day, "public"));
    return history.get(day)!;
  }
  const cards: Card[] = [];
  for (const key of new Set(selected.map(caseId))) {
    const group = selected.filter(r => caseId(r) === key);
    const root = group[0];
    const { question, topic, related, scope } = plan[root.id];
    const statements = group.filter(r => r.kind === "hypothesis").map(h => paraphrase(h, latest, plan[h.id].revisions));
    const gates = root.kind === "bet" ? root.gates.map(g => ({ id: short(g.id), name: dimensions[g.dimension], test: g.test })) : [];
    const routes = root.kind === "bet" ? root.routes.map(r => ({ id: short(r.id), name: r.name })) : [];
    const targets = new Set([...gates, ...statements.flatMap(s => s.claims)].map(x => x.id));
    const withdrawals = new Map<string, ResearchSource>();
    for (const u of latest.updates) if (u.action === "evidence-withdrawn") {
      const o = latest.observations.find(o => o.id === u.target);
      if (o) withdrawals.set(o.source.artifactSha256, u.source);
    }
    const evidence = latest.observations.flatMap(o => {
      const lines = o.lines.filter(l => targets.has(short(l.target))).map(l => ({
        target: short(l.target), ...(l.route && { route: short(l.route) }), relation: l.relation, reason: l.reason,
      }));
      if (!lines.length) return [];
      const withdrawal = withdrawals.get(o.source.artifactSha256);
      return [{ id: short(o.id), group: o.group, source: cite(o.source), title: o.source.title,
        finding: o.finding, limitation: o.limitation, type: describe(o), lines,
        ...(withdrawal && { withdrawal: cite(withdrawal) }) }];
    });
    const dates = new Set([
      ...statements.flatMap(s => [s.source.date, ...s.revisions.map(r => r.source.date)]),
      ...evidence.flatMap(e => e.withdrawal ? [e.source.date, e.withdrawal.date] : [e.source.date]),
    ]);
    for (const { node, knownAt } of rows) {
      if (node.kind !== "update" || sourceOf(node)) continue;
      if (targets.has(short(node.target)) || group.some(g => g.id === node.target)) dates.add(releaseDay(knownAt));
    }
    const steps: Card["history"] = [];
    for (const date of [...dates].filter(d => d <= asOf).concat(asOf).sort()) {
      const v = replay(date);
      const step: Card["history"][number] = { date, status: {}, forecasts: {}, inactive: [] };
      for (const entry of v.statements) if (group.some(r => r.id === entry.hypothesis.id)) {
        step.forecasts[short(entry.hypothesis.id)] = entry.forecast;
        for (const a of entry.atoms) step.status[short(a.id)] = a.status;
      }
      const bet = v.bets.find(b => b.bet.id === key);
      for (const r of bet?.routes ?? []) for (const g of r.gates) step.status[short(g.id) + "-via-" + short(r.id)] = g.status;
      step.inactive = evidence.filter(e => v.inactive.has("research:" + e.id)).map(e => e.id);
      if (steps.at(-1)?.date !== date) steps.push(step);
    }
    cards.push({ id: short(key), title: root.title, kind: root.kind, scope: scope ?? root.scope, topic, question, statements, gates, routes,
      watch: root.kind === "bet" ? root.watch : [], evidence, history: steps, related: (related ?? []).map(id => {
        const target = selected.find(r => r.id === id);
        if (!target) throw Error("Unreleased related question");
        return short(caseId(target));
      }) });
  }
  const release = ResearchReleaseSchema.parse({ version: 1, asOf, cards });
  // Protect against an accidental copy of a captured quotation into a public summary.
  const prose = release.cards.flatMap(c => [c.title, c.scope, c.question, ...c.watch,
    ...c.statements.flatMap(s => [s.summary, s.watch, s.test, ...s.claims.map(a => a.text), ...s.revisions.map(r => r.summary)]),
    ...c.evidence.flatMap(e => [e.finding, e.limitation, ...e.lines.map(l => l.reason)])]);
  for (const n of nodes) {
    const s = sourceOf(n);
    if (s && s.span.length >= 30 && prose.some(p => p.includes(s.span))) throw Error("Review verbatim overlap for " + n.id);
  }
  return release;
}
