/** Pure projections of a validated, private research journal. No clinical grades or write paths. */
import { endOfPeriod, sourceOf } from "./research-events";
import type { Bet, Hypothesis, Observation, ResearchRow, Update } from "./research-schema";

export type ReplayMode = "public" | "edition";
export type Standing = "supported" | "contradicted" | "indirect" | "contested" | "untested" | "cleared" | "open" | "stopped" | "varies";
export type ForecastStatus = "pending" | "overdue-for-review" | "met" | "missed" | "expired-unresolved" | "unscored";
type Edge = { observation: Observation; link: Observation["lines"][number] };
const distinct = (items: string[]) => Array.from(new Set(items));

/** A public reconstruction applies today's editorial question to then-public material.
 * An exact edition starts at the server's actual commit to the research journal.
 * Editorial decisions with no public source are never backdated.
 */
function visible({ node, knownAt }: ResearchRow, at: number, mode: ReplayMode) {
  if (mode === "edition") return Date.parse(knownAt) <= at;
  const s = sourceOf(node);
  if (s) return s.published !== null && endOfPeriod(s.published) <= at;
  return node.kind === "bet" || Date.parse(knownAt) <= at;
}

function assess(edges: Edge[], blocked: boolean, gate: boolean): Standing {
  const has = (rel: Edge["link"]["relation"]) => edges.some(e => e.link.relation === rel);
  if (has("stop")) return "stopped";
  if (blocked || (has("supports") && has("disputes"))) return "contested";
  if (has("disputes")) return "contradicted";
  if (has("supports")) return gate ? "cleared" : "supported";
  if (has("indirect")) return "indirect";
  return gate ? "open" : "untested";
}

function betView(bet: Bet, edges: Edge[], doubts: Update[]) {
  const routes = bet.routes.map(route => {
    const relevant = edges.filter(e => e.link.route === route.id);
    // No union across products, even when they use the same vector, target and indication.
    const products = distinct(relevant.filter(e => e.observation.indication === bet.indication &&
      !["context", "indirect"].includes(e.link.relation)).map(e => e.observation.product!));
    const gates = bet.gates.map(gate => {
      const lines = relevant.filter(e => e.link.target === gate.id);
      const blocked = doubts.some(d => d.target === gate.id);
      const byProduct = products.map(product => ({
        product, status: assess(lines.filter(e => e.observation.product === product), blocked, true),
      }));
      const varies = new Set(byProduct.map(p => p.status)).size > 1;
      const status: Standing = varies ? "varies" : assess(lines, blocked, true);
      return { ...gate, lines, byProduct, status };
    });
    const demonstrated = products.filter((_, i) => gates.every(g => g.byProduct[i].status === "cleared"));
    const stopped = products.length > 0 && products.every((_, i) => gates.some(g => g.byProduct[i].status === "stopped"));
    return { ...route, gates, demonstrated, status: demonstrated.length ? "demonstrated" : stopped ? "stopped" : "open" };
  });
  return { bet, routes, status: routes.some(r => r.demonstrated.length) ? "demonstrated-for-scope" :
    routes.every(r => r.status === "stopped") ? "registered-paths-blocked" : "open" };
}

export function researchAsOf(rows: ResearchRow[], asOf: string, mode: ReplayMode, options: {
  omitBridgeFrom?: string; resolveDoubt?: string;
} = {}) {
  const at = endOfPeriod(asOf);
  if (!Number.isFinite(at)) throw Error("Invalid replay date");
  const visibleRows = rows.filter(r => visible(r, at, mode));
  const nodes = visibleRows.map(r => r.node);
  const bets = nodes.filter(n => n.kind === "bet");
  const hypotheses = nodes.filter(n => n.kind === "hypothesis");
  const roots = [...bets, ...hypotheses];
  const targets = new Set(roots.flatMap(root => (root.kind === "bet" ? root.gates : root.claims).map(c => c.id)));
  const changes = nodes.filter(n => n.kind === "update");
  const observations = nodes.filter(n => n.kind === "observation")
    .map(o => ({ ...o, lines: o.lines.filter(l => targets.has(l.target)) })).filter(o => o.lines.length);
  const visibleEvidence = new Set(observations.map(o => o.id));
  const withdrawnIds = new Set(changes.filter(u => u.action === "evidence-withdrawn").map(u => u.target));
  const withdrawn = new Set(observations.filter(o => withdrawnIds.has(o.id)).map(o => o.source.artifactSha256));
  const inactive = new Set([
    ...observations.filter(o => withdrawn.has(o.source.artifactSha256)).map(o => o.id),
    ...observations.flatMap(o => o.supersedes ? [o.supersedes] : []),
  ].filter(id => visibleEvidence.has(id)));
  const active = observations.filter(o => !inactive.has(o.id));
  const present = new Set([...targets, ...roots.map(r => r.id), ...observations.map(o => o.id)]);
  const available = new Set(active.map(o => o.id));
  // A resolution loses its force if the cited evidence is withdrawn or outside this cut.
  const updates = changes.filter(u => {
    if ("basis" in u && !available.has(u.basis)) return false;
    if (!present.has(u.target)) return false;
    present.add(u.id);
    return true;
  });
  const resolved = new Set(updates.filter(u => u.action === "defeater-resolved").map(u => u.target));
  const doubts = updates.filter(u => u.action === "defeater-opened" && !resolved.has(u.id) && u.id !== options.resolveDoubt);
  const edges = active.flatMap(observation => observation.lines
    .filter(link => !link.bridge || options.omitBridgeFrom !== observation.id).map(link => ({ observation, link })));
  const claims = new Map<string, Standing>();
  const statements = hypotheses.map(h => {
    const atoms = h.claims.map(c => {
      const links = edges.filter(e => e.link.target === c.id);
      const objections = doubts.filter(u => u.target === c.id);
      const missing = (c.premises ?? []).filter(p => claims.get(p) !== "supported");
      const status = assess(links, objections.length > 0 || (missing.length > 0 && links.some(e => e.link.relation === "supports")), false);
      claims.set(c.id, status);
      return { ...c, status, links, objections, missing, groups: distinct(links.map(l => l.observation.group)) };
    });
    const changes = updates.filter(u => u.target === h.id || atoms.some(c => c.id === u.target));
    const review = changes.filter(u => u.action === "adjudicated").at(-1);
    const forecast: ForecastStatus = !h.contract ? "unscored" : review?.action === "adjudicated" ? review.result :
      at > endOfPeriod(h.contract.deadline) ? "overdue-for-review" : "pending";
    return { hypothesis: h, atoms, changes, forecast, successor: hypotheses.find(s => s.supersedes === h.id)?.id };
  });
  const leaderboard = forecastBoard(statements);
  return {
    bets: bets.map(b => betView(b, edges, doubts)), statements, observations, updates,
    inactive, doubts, groups: distinct(active.map(o => o.group)), leaderboard,
  };
}

export type ResearchView = ReturnType<typeof researchAsOf>;
export function forecastBoard(items: { hypothesis: Hypothesis; forecast: ForecastStatus }[]) {
  const speakers = new Map<string, {
    id: string; name: string; met: number; missed: number; pending: number; unresolved: number; unscored: number; ids: string[];
  }>();
  for (const { hypothesis: h, forecast } of items) {
    const speaker = h.attribution.speaker;
    const row = speakers.get(speaker.id) ?? { ...speaker, met: 0, missed: 0, pending: 0, unresolved: 0, unscored: 0, ids: [] as string[] };
    row.ids.push(h.id);
    if (!h.contract || forecast === "unscored") row.unscored++;
    else if (forecast === "met" || forecast === "missed") row[forecast]++;
    else if (forecast === "pending") row.pending++;
    else row.unresolved++;
    speakers.set(speaker.id, row);
  }
  const scores = [...speakers.values()].map(row => {
    const total = row.met + row.missed;
    return { ...row, total, rate: total ? row.met / total : null, rank: null as number | null };
  }).sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1) || b.total - a.total ||
    b.ids.length - a.ids.length || a.name.localeCompare(b.name));
  for (const [i, score] of scores.entries()) {
    if (score.rate !== null) score.rank = i && scores[i - 1].rate === score.rate ? scores[i - 1].rank : i + 1;
  }
  return scores;
}
