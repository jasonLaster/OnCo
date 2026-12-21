/**
 * Thin Convex-backed facade for rare-disease pipeline pages, terms, signoffs, and the rare-diseases hub.
 * Reads materialized datasets from `.convex-edition/site/` via `siteRareDossiers()` and `siteContentData()`.
 */
import { siteContentData, siteRareDossiers } from "@/lib/convex-site";
import type { TermInput } from "@/lib/schema";
import type { Schedule } from "@/lib/surveillance";
import type { Dossier } from "./dossiers";

type Claim = { text: string; evidence: Array<{ src: string; quote: string }> };
export type Generated = {
  /** The record that already exists for this disease, if one did when the page was written; then no new record is made. */
  hub?: string;
  orpha: string; slug: string; name: string; synonyms: string[]; generated: string; model: string;
  sources: Record<string, { label: string; url: string; kind: string }>;
  tldr: Claim; summary: Claim[]; facts: Array<Claim & { value: string }>; urgent: Array<Claim & { sign: string }>; how: Claim[];
  ages: Array<Claim & { age: string; title: string }>; body: Array<Claim & { part: string; name: string }>;
  checks: Array<Claim & { organ: string; test: string; who: string; start: string; repeat: string }>;
  diagnosis: Claim[]; alike: Array<Claim & { name: string }>;
  treatments: Array<Claim & { name: string; use: string; watch: string; standing: string }>;
  family: Array<Claim & { q: string }>; living: Array<Claim & { title: string }>;
  differ: Array<{ q: string; a: Claim; b: Claim }>; ask: Array<{ when: string; qs: string[] }>; unknowns: Claim[];
};

/** Who read a page, and when: a clinician or a patient organisation, by name, with their say-so. */
type Signoff = { by: string; role: string; on: string };

type RareSignoffContent = { count: number; signoffs: Record<string, Signoff> };
type RareMetaContent = { rareHub?: TermInput };
type RareDossierPayloadLike = { raw?: Generated };

const SIGNED: Record<string, Signoff> = siteContentData<RareSignoffContent>("rare/signoff").signoffs;

const GENERATED: Generated[] = siteRareDossiers()
  .map((row) => (row.payload as RareDossierPayloadLike).raw)
  .filter((raw): raw is Generated => Boolean(raw))
  .sort((a, b) => (`${a.slug}.json` < `${b.slug}.json` ? -1 : `${a.slug}.json` > `${b.slug}.json` ? 1 : 0));

const src = (c: Claim) => c.evidence[0].src;

export type GeneratedPage = { slug: string; hub: string; generated: string; signed?: Signoff; dossier: Dossier; schedule?: Schedule };

function page(g: Generated): GeneratedPage {
  const signed = SIGNED[g.slug];
  const parts = [...new Set(g.body.map((b) => b.part))];
  const dossier: Dossier = {
    facts: g.facts.map((f) => ({ value: f.value, label: f.text, src: src(f) })),
    urgent: g.urgent.map((u) => ({ sign: u.sign, why: u.text, src: src(u) })),
    ages: g.ages.map((a) => ({ age: a.age, title: a.title, text: a.text, src: src(a) })),
    body: parts.map((part) => ({ part, items: g.body.filter((b) => b.part === part).map((b) => ({ name: b.name, text: b.text, src: src(b) })) })),
    diagnosis: { intro: "", groups: g.diagnosis.length ? [{ title: "What to know", items: g.diagnosis.map((d) => d.text) }] : [], note: "", src: g.diagnosis[0] ? src(g.diagnosis[0]) : src(g.tldr) },
    treatments: g.treatments.map((t) => ({ name: t.name, use: t.use, shows: t.text, watch: t.watch, standing: t.standing as Dossier["treatments"][number]["standing"], src: src(t) })),
    results: [],
    disputes: g.differ.map((d) => ({ q: d.q, a: d.a.text, b: d.b.text, now: "", srcs: [...new Set([src(d.a), src(d.b)])] })),
    ask: g.ask,
    help: [],
    how: { steps: g.how.map((h) => h.text), src: g.how[0] ? src(g.how[0]) : src(g.tldr) },
    family: g.family.map((f) => ({ q: f.q, a: f.text, src: src(f) })),
    living: g.living.map((l) => ({ title: l.title, text: l.text, src: src(l) })),
    alike: g.alike.map((a) => ({ name: a.name, tell: a.text, src: src(a) })),
    history: [],
    unknowns: g.unknowns.map((u) => u.text),
    sources: g.sources,
  };
  const schedule: Schedule | undefined = g.checks.length
    ? { subject: g.slug, note: "From published recommendations. A specialist may advise more or fewer.", checks: g.checks.map((c) => ({ organ: c.organ, test: c.test, who: c.who, start: c.start, repeat: c.repeat, src: src(c) })), sources: Object.fromEntries(g.checks.map((c) => [src(c), g.sources[src(c)]])) }
    : undefined;
  return { slug: g.slug, hub: g.hub ?? g.slug, generated: g.generated, signed, dossier, schedule };
}

export const generatedPages: GeneratedPage[] = GENERATED.map(page);

export const generatedTerms: TermInput[] = GENERATED.filter((g) => !g.hub).map((g) => ({
  id: g.slug, kind: "term", category: "genetics", name: g.name, aka: g.synonyms, asOf: g.generated, tags: ["rare-disease"], related: ["rare-diseases"],
  tldr: g.tldr.text, summary: g.summary.map((s) => s.text).join("\n\n"),
  notes: [`Orphanet ORPHA:${g.orpha}.`, SIGNED[g.slug] ? `Read by ${SIGNED[g.slug].by}, ${SIGNED[g.slug].role}, on ${SIGNED[g.slug].on}.` : "Written by a program from the sources listed, with each statement checked against its source."],
  links: [...new Map([g.tldr, ...g.summary].flatMap((c) => c.evidence).map((e) => [e.src, { label: g.sources[e.src].label, url: g.sources[e.src].url }])).values()],
}));

const metaHub = siteContentData<RareMetaContent>("rare/meta").rareHub;

/** The record every rare disease hangs from, so a newly written one is never an orphan. */
export const rareHub: TermInput = metaHub ?? {
  id: "rare-diseases", kind: "term", category: "clinical", name: "Rare diseases", aka: ["rare disease", "orphan disease"], asOf: "2026-12-09", tags: ["rare-disease"],
  tldr: "A rare disease is one that affects few people, though there are thousands of them. Several share their biology with cancer, which is why some cancer medicines now treat them.",
  summary: "Orphanet, the European reference for rare diseases, gives each one a number, and publishes its genes, signs and inheritance as open data.\n\nTuberous sclerosis complex and CLOVES syndrome are caused by the same growth signals that drive many cancers, and are treated with medicines first made for cancer.",
  related: ["tuberous-sclerosis-complex", "cloves-syndrome", ...GENERATED.map((g) => g.hub ?? g.slug)],
  links: [{ label: "Orphanet", url: "https://www.orpha.net" }],
};
