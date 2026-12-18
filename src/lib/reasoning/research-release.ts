
/** The release is a separate, positive list of fields. Never serialize journal rows to the Explorer. */
import { z } from "zod";
import { endOfPeriod } from "./research-events";

const text = z.string().min(1).max(2000).refine(s => s.trim() && !/https?:\/\/|file:\/|\/Users\/|\.obsidian\b/i.test(s));
const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(130);
const day = z.iso.date();
const citation = z.strictObject({
  url: z.url({ protocol: /^https$/, hostname: z.regexes.domain }).refine(raw => {
    const u = new URL(raw);
    return !u.username && !u.password && !u.port && !u.hostname.endsWith(".example") &&
      !/(?:^|[?&])(?:access_token|token|key|authorization|x-amz-signature)=/i.test(u.search);
  }),
  publisher: text, date: day, access: z.enum(["full-primary", "abstract-only", "preview-excerpt", "secondary-summary"]),
});
const standing = z.enum(["supported", "contradicted", "indirect", "contested", "untested", "cleared", "open", "stopped", "varies"]);
const forecast = z.enum(["pending", "overdue-for-review", "met", "missed", "expired-unresolved", "unscored"]);
const statement = z.strictObject({
  id, author: text, authorId: id, reportedBy: text.optional(), source: citation, summary: text, modality: text,
  form: text, scoring: text, test: text, watch: text,
  claims: z.array(z.strictObject({ id, role: z.enum(["premise", "attributed", "editorial-test"]), text })).min(1),
  revisions: z.array(z.strictObject({ source: citation, summary: text, withdrawn: z.boolean() })),
});
const evidence = z.strictObject({
  id, group: id, source: citation, title: text, type: text, finding: text, limitation: text,
  lines: z.array(z.strictObject({ target: id, route: id.optional(), reason: text,
    relation: z.enum(["supports", "disputes", "indirect", "context", "stop"]) })).min(1),
  withdrawal: citation.optional(),
});
const card = z.strictObject({
  id, kind: z.enum(["bet", "hypothesis"]), topic: text, title: text, question: text, scope: text,
  statements: z.array(statement), watch: z.array(text), evidence: z.array(evidence),
  routes: z.array(z.strictObject({ id, name: text })),
  gates: z.array(z.strictObject({ id, name: text, test: text })),
  related: z.array(id),
  // Each step is computed by the same replay as the private reader. No editor notes are published.
  history: z.array(z.strictObject({
    date: day, status: z.record(id, standing), forecasts: z.record(id, forecast), inactive: z.array(id),
  })).min(1),
});
export const ResearchReleaseSchema = z.strictObject({
  version: z.literal(1), asOf: day, cards: z.array(card).min(1).max(512),
}).superRefine(({ asOf, cards }, ctx) => {
  const ids = new Set(cards.map(c => c.id));
  const fail = (message: string) => ctx.addIssue({ code: "custom", message });
  if (ids.size !== cards.length) fail("Duplicate question");
  for (const c of cards) {
    if (c.related.some(id => !ids.has(id) || id === c.id)) fail("Unknown related question");
    if (c.kind === "bet" ? !c.gates.length || !c.routes.length || c.statements.length :
      !c.statements.length || c.gates.length || c.routes.length) fail("Invalid question shape");
    const claims = c.statements.flatMap(s => s.claims);
    const targets = new Set([...c.gates, ...claims].map(t => t.id));
    const states = new Set([...claims.map(claim => claim.id),
      ...c.gates.flatMap(g => c.routes.map(r => g.id + "-via-" + r.id))]);
    const evidenceIds = new Set(c.evidence.map(e => e.id));
    const statementIds = new Set(c.statements.map(s => s.id));
    if (targets.size !== claims.length + c.gates.length || evidenceIds.size !== c.evidence.length ||
        statementIds.size !== c.statements.length) fail("Duplicate research ID");
    for (const e of c.evidence) {
      if (e.source.date > asOf || (e.withdrawal && (e.withdrawal.date < e.source.date || e.withdrawal.date > asOf))) fail("Invalid evidence date");
      if (e.lines.some(l => !targets.has(l.target) || (c.kind === "bet" ?
        !c.routes.some(r => r.id === l.route) : !!l.route))) fail("Evidence outside its question");
    }
    for (const s of c.statements) {
      if (s.source.date > asOf || s.revisions.some(r => r.source.date > asOf || r.source.date < s.source.date)) fail("Invalid statement date");
    }
    if (c.history.at(-1)?.date !== asOf) fail("Incomplete question history");
    for (const [i, step] of c.history.entries()) {
      if (step.date > asOf || (i && step.date <= c.history[i - 1].date)) fail("History out of order");
      if (Object.keys(step.status).some(id => !states.has(id)) ||
          Object.keys(step.forecasts).some(id => !statementIds.has(id)) ||
          step.inactive.some(id => !evidenceIds.has(id))) fail("History outside its question");
    }
  }
});
export type ResearchRelease = z.infer<typeof ResearchReleaseSchema>;

export function releaseDay(value: string | null) {
  if (!value || !Number.isFinite(endOfPeriod(value))) throw Error("Release needs a dated public source");
  return new Date(endOfPeriod(value)).toISOString().slice(0, 10);
}
