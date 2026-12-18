/** Reviewed editorial copy. All evidence and author references resolve inside the public
 * selection. An analyst's forecast has its own namespace, probability and adjudication. */
import { z } from "zod";
import { endOfPeriod } from "./research-events";

export const publicText = z.string().min(1).max(2000).refine(s =>
  s.trim() && !/https?:\/\/|file:\/|\/Users\/|\.obsidian\b/i.test(s));
export const publicId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(130);
const text = publicText, id = publicId, day = z.iso.date();
const url = z.url({ protocol: /^https$/, hostname: z.regexes.domain }).max(4000).refine(raw => {
  let u: URL;
  try { u = new URL(raw); } catch { return false; }
  const sensitive = /^(?:access_token|token|key|api[-_]?key|authorization|x-amz-signature|signature|sig)$/i;
  return !u.username && !u.password && !u.port && !/\.(?:example|local|localhost|internal|test|invalid)$/i.test(u.hostname) &&
    ![...u.searchParams.keys(), ...new URLSearchParams(u.hash.slice(1)).keys()].some(k => sensitive.test(k));
});
export const publicCitation = z.strictObject({
  url, publisher: text, date: day, period: z.string().regex(/^\d{4}(-\d\d)?$/).optional(),
  access: z.enum(["full-primary", "abstract-only", "preview-excerpt", "secondary-summary"]),
}).refine(s => !s.period || endOfPeriod(s.period) === endOfPeriod(s.date));
const distinct = (values: string[]) => values.length === new Set(values).size;
const ids = z.array(id).max(512).refine(distinct, "Repeated reference");
const refs = ids.refine(xs => xs.length > 0, "A source is required");
const passage = z.strictObject({ text, refs });
const datedReading = z.strictObject({ ref: id, text });
const assumption = z.strictObject({
  id, name: text, status: z.enum(["supported", "challenged", "open"]),
  needs: ids, why: text, consequence: text, refs,
});
const forecast = z.strictObject({
  id, question: text, probability: z.int().min(1).max(99), issued: day, by: day,
  why: text, refs, resolver: text, url, yes: text, no: text, unresolved: text,
  decision: z.strictObject({
    result: z.enum(["yes", "no", "unresolved"]), reviewed: day, reason: text, source: publicCitation,
  }).optional(),
});
const theme = z.strictObject({
  id, name: text, stance: z.enum(["stronger", "weaker", "narrow", "mixed", "open"]),
  headline: text, lead: text, cases: refs, caseFor: passage, rival: passage, verdict: passage, search: passage,
  comparison: z.strictObject({ earlier: datedReading, later: datedReading, conclusion: passage }).optional(),
  events: z.array(z.strictObject({
    ref: id, kind: z.enum(["for", "against", "boundary", "voice", "withdrawn", "revision"]), change: text,
  })).min(2),
  authors: z.array(z.strictObject({
    statement: id, before: text, after: text, refs,
    reading: z.enum(["early", "open", "adjacent", "narrow", "updated", "snapshot"]),
  })),
  assumptions: z.array(assumption).min(2).max(40), forecasts: z.array(forecast).min(1).max(20),
  milestones: z.array(z.strictObject({ event: text, ref: id, up: text, down: text })).min(1),
});
// No imported markup, arbitrary table cells, private locators or client-supplied endpoints.
const roster = z.strictObject({
  theme: id, ref: id, asOf: day,
  issuers: z.array(z.strictObject({ id, name: text, lead: text, filing: id })).min(1),
  rows: z.array(z.strictObject({
    nct: z.string().regex(/^NCT\d{8}$/), sponsor: id, product: text, date: day, enrolling: z.boolean(),
    firstResult: day.optional(),
  })).min(1).max(512),
});
export const AnalysisSchema = z.strictObject({ themes: z.array(theme).min(1).max(64), roster: roster.optional() });
export type Analysis = z.infer<typeof AnalysisSchema>;

type Source = z.infer<typeof publicCitation>;
type Selection = {
  id: string; statements: { id: string; source: Source; revisions: { source: Source }[] }[];
  evidence: { id: string; source: Source; withdrawal?: Source }[];
};

export function checkAnalysis({ themes, roster }: Analysis, cards: Selection[], asOf: string, fail: (s: string) => void) {
  if (!distinct(themes.map(t => t.id))) fail("Duplicate theme");
  if (!distinct(themes.flatMap(t => t.forecasts.map(f => f.id)))) fail("Duplicate editorial forecast");
  if (roster && !themes.some(t => t.id === roster.theme)) fail("Unknown roster theme");
  for (const t of themes) {
    const selection = cards.filter(c => t.cases.includes(c.id));
    if (selection.length !== t.cases.length) fail("Unknown theme question");
    const sources = new Map<string, Source>();
    const people = new Set<string>(), revisions = new Set<string>(), withdrawn = new Set<string>();
    const types = new Map<string, string>();
    function cite(key: string, s: Source, type: string) {
      const old = sources.get(key);
      if (old && (old.url !== s.url || old.date !== s.date || types.get(key) !== type)) fail("Conflicting source identity");
      types.set(key, type);
      sources.set(key, s);
    }
    for (const card of selection) {
      for (const s of card.statements) {
        people.add(s.id);
        cite(s.id, s.source, "statement");
        s.revisions.forEach((r, i) => {
          const ref = s.id + "-revision-" + (i + 1);
          revisions.add(ref);
          cite(ref, r.source, "revision");
        });
      }
      for (const e of card.evidence) {
        cite(e.id, e.source, "evidence");
        if (e.withdrawal) {
          cite(e.id + "-withdrawal", e.withdrawal, "notice");
          withdrawn.add(e.id);
          withdrawn.add(e.id + "-withdrawal");
        }
      }
    }
    const cited = [t.caseFor, t.rival, t.verdict, t.search, ...t.authors, ...t.assumptions, ...t.forecasts];
    const pointers = [...cited.flatMap(x => x.refs), ...t.milestones.map(m => m.ref), ...t.events.map(e => e.ref)];
    if (pointers.some(ref => !sources.has(ref))) fail("Analysis outside selected sources in " + t.id);
    if (!distinct(t.events.map(e => e.ref))) fail("Duplicate timeline event");
    if (t.comparison) {
      const { earlier, later, conclusion } = t.comparison;
      const a = sources.get(earlier.ref), b = sources.get(later.ref);
      if (!a || !b || a.date >= b.date || ![earlier, later].every(x => t.events.some(e => e.ref === x.ref)) ||
        conclusion.refs.some(key => !sources.has(key))) fail("Comparison needs two ordered timeline events and selected sources");
    }
    for (const e of t.events) {
      if (people.has(e.ref) !== (e.kind === "voice") || revisions.has(e.ref) !== (e.kind === "revision") ||
          withdrawn.has(e.ref) !== (e.kind === "withdrawn")) fail("Timeline mislabels attribution or withdrawal");
    }
    if (!distinct(t.authors.map(a => a.statement))) fail("Duplicate author assessment");
    for (const a of t.authors) {
      if (!people.has(a.statement)) fail("Unknown author statement");
      if (a.reading === "early" && !a.refs.some(ref => types.get(ref) === "evidence" &&
        !withdrawn.has(ref) && (sources.get(ref)?.date ?? "") > (sources.get(a.statement)?.date ?? ""))) {
        fail("An early call needs dated subsequent evidence");
      }
      if (a.reading === "updated" && !a.refs.some(ref => revisions.has(ref) &&
        ref.startsWith(a.statement + "-revision-"))) fail("An author update needs their own revision");
    }
    const known = new Set<string>();
    for (const a of t.assumptions) {
      if (known.has(a.id) || a.needs.some(key => !known.has(key))) fail("Repeated or forward assumption");
      known.add(a.id);
    }
    for (const f of t.forecasts) {
      if (f.issued > asOf || f.by <= f.issued || f.refs.some(ref => (sources.get(ref)?.date ?? "") > f.issued)) {
        fail("Forecast uses hindsight or invalid dates");
      }
      if (!distinct([f.yes, f.no, f.unresolved])) fail("Forecast outcomes must be distinct");
      const d = f.decision;
      if (d && (d.reviewed > asOf || d.reviewed < f.by || d.source.date > d.reviewed ||
        d.source.date <= f.issued || d.source.access === "preview-excerpt" || d.source.access === "secondary-summary")) {
        fail("Decision needs a dated, subsequent primary source and a completed window");
      }
    }
    if (roster?.theme === t.id) {
      const issuers = new Set(roster.issuers.map(i => i.id));
      const record = sources.get(roster.ref);
      if (!record || !record.url.startsWith("https://clinicaltrials.gov/api/v2/studies?") ||
          roster.asOf > record.date || roster.issuers.length !== issuers.size ||
          !distinct(roster.issuers.map(i => i.lead)) || !distinct(roster.issuers.map(i => i.filing)) ||
          roster.issuers.some(i => {
            const filing = sources.get(i.filing);
            return !filing || !filing.url.startsWith("https://www.sec.gov/Archives/edgar/data/") || filing.date > roster.asOf;
          })) fail("Unverified registry or issuer reference");
      if (!distinct(roster.rows.map(r => r.nct)) || roster.rows.some(r => !issuers.has(r.sponsor) ||
          r.date > roster.asOf || (r.firstResult && r.firstResult > r.date))) fail("Invalid or duplicate roster entry");
    }
  }
}
