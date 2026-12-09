import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { StaticTable, type StaticColumn, type StaticRow } from "@/components/filters/StaticTable";
import { Container, PageHeader, Section } from "@/components/ui";
import { DOSSIERS, type Dossier, type Src } from "@/data/rare/dossiers";
import { generatedPages } from "@/data/rare/generated";
import studies from "@/data/rare/studies.json";
import { STUDY_LINES } from "@/data/rare/studies";
import { scheduleFor } from "@/data/surveillance";
import { graph } from "@/lib/graph";
import { phaseLabel, routeFor } from "@/lib/kinds";
import { rareDiseases, rareSections } from "@/lib/rare-diseases";
import type { Entity } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { thenLabel } from "@/lib/surveillance";

/**
 * A medicine, gene or company here was written up for cancer, and its one-line summary would tell a family about the
 * wrong disease (sirolimus: skin cancer after a transplant). Only records written for rare diseases show theirs.
 */
const aboutDisease = (e: Entity) => e.tags.includes("rare-disease");

/** A section that is left out when there is nothing in it. */
function Part({ show, id, title, children }: { show: boolean; id: string; title: string; children: React.ReactNode }) {
  return show ? <Section id={id} title={title}>{children}</Section> : null;
}

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return rareDiseases().map((d) => ({ id: d.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const d = rareDiseases().find((x) => x.slug === id);
  return d ? pageMeta({ title: d.hub.name, description: d.hub.tldr, path: `/rare/${id}/`, noindex: true }) : {};
}

const CHECK_COLS: StaticColumn[] = [
  { key: "organ", label: "Part of the body", filterable: true }, { key: "test", label: "Check" }, { key: "who", label: "Who" },
  { key: "start", label: "Starts" }, { key: "then", label: "Then" },
];
const TREAT_COLS: StaticColumn[] = [
  { key: "name", label: "Treatment", className: "min-w-[150px]" }, { key: "use", label: "Used for", className: "min-w-[150px]" }, { key: "shows", label: "What it has shown", className: "min-w-[200px]" },
  { key: "watch", label: "Watch for", className: "min-w-[180px]" }, { key: "standing", label: "Standing", filterable: true, order: ["Approved", "In use", "In trials", "Stopped"] }, { key: "src", label: "Source" },
];
const TRIAL_COLS: StaticColumn[] = [
  { key: "name", label: "Trial", className: "min-w-[220px]" }, { key: "status", label: "Status", filterable: true, order: ["Recruiting", "Opening soon", "Running, full", "Finished", "Stopped early"] }, { key: "phase", label: "Phase", filterable: true },
  { key: "people", label: "People", numeric: true }, { key: "found", label: "In plain words", className: "min-w-[320px]" },
];
const PAPER_COLS: StaticColumn[] = [
  { key: "year", label: "Year", numeric: true }, { key: "name", label: "Paper", className: "min-w-[260px]" }, { key: "found", label: "What it found", className: "min-w-[320px]" },
];
const STUDY_COLS: StaticColumn[] = [
  { key: "line", label: "Study", className: "min-w-[280px]" }, { key: "kind", label: "Type", filterable: true }, { key: "status", label: "Status", filterable: true }, { key: "ages", label: "Ages" }, { key: "where", label: "Countries", filterable: true, className: "min-w-[160px]" }, { key: "nct", label: "Registry" },
];
const SITE_COLS: StaticColumn[] = [{ key: "name", label: "Hospital", className: "min-w-[220px]" }, { key: "city", label: "City" }, { key: "country", label: "Country", filterable: true }, { key: "why", label: "Running", className: "min-w-[260px]" }];
const CLINIC_COLS: StaticColumn[] = [{ key: "place", label: "Clinic" }, { key: "country", label: "Nation", filterable: true }, { key: "sees", label: "Sees", filterable: true }];
type Study = { status: string; min: string | null; max: string | null; countries: string[]; sites: Array<{ name: string; city: string; country: string }> };
const STUDY_STATUS: Record<string, string> = { RECRUITING: "Recruiting", NOT_YET_RECRUITING: "Opening soon", ACTIVE_NOT_RECRUITING: "Running, full", ENROLLING_BY_INVITATION: "By invitation", AVAILABLE: "Available" };
const ages = (s: Study) => { const m = s.min && !/^0 /.test(s.min) ? s.min.toLowerCase() : null; const x = s.max && parseInt(s.max) < 90 ? s.max.toLowerCase() : null; return m && x ? `${m} to ${x}` : m ? `${m} and over` : x ? `up to ${x}` : "Any age"; };
const TRIAL_STATUS: Record<string, string> = { recruiting: "Recruiting", planned: "Opening soon", active: "Running, full", withdrawn: "Stopped early" };

const ext = (s: Src) => ({ text: s.label, href: s.url, ext: true, muted: true });
const href = (id?: string) => { const e = id ? graph().get(id) : undefined; return e ? routeFor(e) : undefined; };

function Source({ d, k }: { d: Dossier; k: string }) {
  const s = d.sources[k];
  return <a href={s.url} rel="noopener" className="text-xs text-muted underline">{s.label}</a>;
}

/** A result as bars on a fixed 0 to 100 scale, so a small effect looks small, with the value written beside each. */
function Result({ d, r }: { d: Dossier; r: Dossier["results"][number] }) {
  return (
    <figure className="rounded-xl border border-border bg-card p-4">
      <figcaption><span className="block font-medium">{r.title}</span><span className="block text-sm text-muted">{r.what}</span></figcaption>
      <dl className="mt-3 space-y-2">
        {r.rows.map((x) => (
          <div key={x.name} className="grid grid-cols-[6rem_1fr_3.2rem] items-center gap-2 text-sm">
            <dt>{x.name}</dt>
            <dd className="h-3 rounded-full bg-surface" aria-hidden><div className="h-3 rounded-full" style={{ width: `${x.value}%`, background: x.control ? "var(--muted)" : "var(--accent-solid)" }} /></dd>
            <dd className="text-end font-semibold tabular-nums">{x.value}{r.unit}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3"><Source d={d} k={r.src} /></p>
    </figure>
  );
}

function Records({ items }: { items: Entity[] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {items.map((e) => (
        <li key={e.id} className="rounded-lg border border-border p-4">
          <Link href={routeFor(e)} className="font-medium hover:underline">{e.name}</Link>
          {aboutDisease(e) && <p lang="en" className="mt-1 text-sm text-muted">{e.tldr}</p>}
        </li>
      ))}
    </ul>
  );
}

const NAV = [["urgent", "Get help now"], ["how", "What causes it"], ["ages", "By age"], ["body", "In the body"], ["checks", "Check-ups"], ["diagnosis", "Diagnosis"], ["treatments", "Treatments"], ["trials", "Trials"], ["hospitals", "Hospitals"], ["family", "Family"], ["living", "Living with it"], ["differ", "Where experts differ"], ["ask", "Questions to ask"], ["help", "Find help"], ["history", "History"], ["unknown", "Not yet known"], ["all", "Everything"]] as const;

export default async function RareDiseasePage({ params }: Props) {
  const { id } = await params;
  const r = rareDiseases().find((x) => x.slug === id);
  const made = generatedPages.find((x) => x.slug === id);
  const d = DOSSIERS[id] ?? made?.dossier;
  if (!r || !d) notFound();
  const sections = rareSections(r);
  const of = (kind: string) => sections.find((s) => s.kind === kind)?.items ?? [];
  const sched = scheduleFor(id) ?? made?.schedule;

  const checks: StaticRow[] = (sched?.checks ?? []).map((c, i) => ({ id: String(i), organ: c.organ, test: { text: c.test, strong: true }, who: c.who, start: c.start, then: thenLabel(c) }));
  const treats: StaticRow[] = d.treatments.map((t) => ({ id: t.name, name: { text: t.name, strong: true, href: href(t.ref) }, use: t.use, shows: t.shows, watch: t.watch, standing: t.standing, src: ext(d.sources[t.src]) }));
  const trials: StaticRow[] = of("trial").flatMap((e) => (e.kind === "trial" ? [{ id: e.id, name: { text: e.name, strong: true, href: routeFor(e) }, status: TRIAL_STATUS[e.status ?? ""] ?? "Finished", phase: phaseLabel(e.phase), people: e.enrolled ?? "", found: e.tldr }] : []));
  const papers: StaticRow[] = of("paper").flatMap((e) => (e.kind === "paper" ? [{ id: e.id, year: e.year, name: { text: e.name, href: routeFor(e) }, found: e.tldr }] : []));
  const mine = Object.entries(STUDY_LINES).filter(([, l]) => l.disease === id).map(([nct, l]) => ({ nct, l, s: (studies as Record<string, Study>)[nct] }));
  const studyRows: StaticRow[] = mine.map(({ nct, l, s }) => ({ id: nct, line: l.line, kind: l.kind, status: STUDY_STATUS[s.status] ?? "Finished", ages: ages(s), where: s.countries.map((c) => ({ text: c })), nct: { text: nct, href: `https://clinicaltrials.gov/study/${nct}`, ext: true } }));
  // Hospitals the registry names as recruiting; a sponsor that hides its sites ("Novartis Investigative Site") tells a family nothing.
  const bySite = new Map<string, { name: string; city: string; country: string; why: string[] }>();
  for (const { l, s } of mine) for (const x of s.sites) {
    if (/investigative site/i.test(x.name)) continue;
    const k = `${x.name}|${x.city}`; const v = bySite.get(k) ?? { ...x, why: [] }; v.why.push(l.line.split(/[:,(.]/)[0]); bySite.set(k, v);
  }
  const siteRows: StaticRow[] = [...bySite.entries()].map(([k, v]) => ({ id: k, name: v.name, city: v.city, country: v.country, why: [...new Set(v.why)].join("; ") })).sort((a, b) => `${a.country}${a.name}`.localeCompare(`${b.country}${b.name}`));

  const has = {
    urgent: d.urgent.length > 0,
    how: d.how.steps.length > 0,
    ages: d.ages.length > 0,
    body: d.body.length > 0,
    diagnosis: d.diagnosis.groups.length > 0,
    treatments: treats.length > 0,
    trials: studyRows.length + trials.length > 0,
    hospitals: siteRows.length > 0 || !!d.clinics,
    family: d.family.length > 0,
    living: d.living.length > 0,
    differ: d.disputes.length > 0,
    ask: d.ask.length > 0,
    help: d.help.length > 0,
    history: d.history.length > 0,
    unknown: d.unknowns.length > 0,
    checks: !!sched, all: true,
  };

  return (
    <>
      <PageHeader kicker={<Link href="/rare/" className="kicker hover:text-foreground">Rare diseases</Link>} title={r.hub.name} lede={r.hub.tldr} />
      <Container className="pb-16">
        {made && !made.signed && (
          <div role="note" className="mb-6 max-w-3xl rounded-xl border-2 border-accent bg-card p-4 text-[15px]">
            <p className="font-semibold">No doctor has read this page yet</p>
            <p className="mt-1">A program drafted it from published sources on {made.generated}, and checked each statement against its source. Warning signs, check-ups and treatments are held back until a specialist or patient organisation has read them. Please ask your own team.</p>
          </div>
        )}
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {d.facts.map((f) => (
            <div key={f.label} className="flex flex-col rounded-xl border border-border bg-card p-4">
              <dt className="order-2 mt-1 text-sm text-muted">{f.label}</dt>
              <dd className="order-1 text-xl font-semibold tracking-tight">{f.value}</dd>
              <dd className="order-3 mt-2"><Source d={d} k={f.src} /></dd>
            </div>
          ))}
        </dl>
        <nav aria-label="On this page" className="mt-5 flex flex-wrap gap-2">
          {NAV.filter(([k]) => has[k]).map(([k, label]) => <a key={k} href={`#${k}`} className="rounded-full border border-border px-3 py-1.5 text-sm hover:border-border-strong hover:bg-surface">{label}</a>)}
        </nav>

        <Part show={has.urgent} id="urgent" title="When to get help now">
          <ul className="divide-y divide-border rounded-xl border-2 border-accent bg-card">
            {d.urgent.map((u) => <li key={u.sign} className="p-4"><p className="font-semibold">{u.sign}</p><p className="mt-0.5 text-[15px]">{u.why}</p><Source d={d} k={u.src} /></li>)}
          </ul>
        </Part>

        <Part show={has.how} id="how" title="What causes it">
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {d.how.steps.map((x, i) => <li key={x} className="rounded-xl border border-border bg-card p-4"><span className="text-sm font-semibold text-accent">{i + 1}</span><p className="mt-1 text-[15px]">{x}</p></li>)}
          </ol>
          <p className="mt-2"><Source d={d} k={d.how.src} /></p>
        </Part>

        <Part show={has.ages} id="ages" title="What can happen, by age">
          <p className="mb-4 max-w-3xl text-sm text-muted">No one has everything here, and many people have only a few.</p>
          <ol className="relative ms-2 space-y-6 border-s-2 border-border ps-6">
            {d.ages.map((a) => (
              <li key={a.age + a.title} className="relative before:absolute before:-start-[31px] before:top-1.5 before:h-3 before:w-3 before:rounded-full before:bg-accent-solid">
                <p className="kicker">{a.age}</p>
                <p className="font-semibold">{a.ref && href(a.ref) ? <Link href={href(a.ref)!} className="hover:underline">{a.title}</Link> : a.title}</p>
                <p className="max-w-2xl text-[15px]">{a.text}</p>
                <Source d={d} k={a.src} />
              </li>
            ))}
          </ol>
        </Part>

        <Part show={has.body} id="body" title="What it can do in the body">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {d.body.map((b) => (
              <div key={b.part} className="rounded-xl border border-border bg-card p-4">
                <h3 className="font-semibold">{b.part}</h3>
                <ul className="mt-3 space-y-4">
                  {b.items.map((x) => (
                    <li key={x.name}>
                      <div className="flex items-baseline justify-between gap-3">
                        {href(x.ref) ? <Link href={href(x.ref)!} className="font-medium underline decoration-border-strong underline-offset-2">{x.name}</Link> : <span className="font-medium">{x.name}</span>}
                        {x.pct !== undefined && <span className="shrink-0 text-sm font-semibold tabular-nums">{x.pct}%</span>}
                      </div>
                      {x.pct !== undefined && <div aria-hidden className="mt-1 h-1.5 rounded-full bg-surface"><div className="h-1.5 rounded-full bg-accent-solid" style={{ width: `${x.pct}%` }} /></div>}
                      <p className="mt-1 text-sm text-muted">{x.text}{x.of ? ` Share of: ${x.of}.` : ""}</p>
                      <Source d={d} k={x.src} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {d.body.some((b) => b.items.some((x) => x.pct !== undefined)) && <p className="mt-3 text-sm text-muted">Shares come from specialist clinics and registries, which see more severe cases, so they can overstate how common a feature is.</p>}
        </Part>

        {sched && (
          <Section id="checks" title="Check-ups: what, and how often">
            <p className="mb-3 max-w-3xl text-sm text-muted">{sched.note} {Object.values(sched.sources).map((x) => <a key={x.url} href={x.url} rel="noopener" className="underline">{x.label}</a>)}</p>
            <StaticTable rows={checks} columns={CHECK_COLS} noun="checks" scroll />
          </Section>
        )}

        <Part show={has.diagnosis} id="diagnosis" title="How it is diagnosed">
          <p className="max-w-3xl text-[15px]">{d.diagnosis.intro}</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {d.diagnosis.groups.map((g) => (
              <div key={g.title} className="rounded-xl border border-border bg-card p-4"><h3 className="font-semibold">{g.title}</h3><ul className="mt-2 list-disc space-y-1 ps-5 text-[15px]">{g.items.map((i) => <li key={i}>{i}</li>)}</ul></div>
            ))}
          </div>
          {d.alike.length > 0 && <h3 className="mt-6 font-semibold">What else it could be</h3>}
          <dl className="mt-2 grid gap-3 sm:grid-cols-2">{d.alike.map((a) => <div key={a.name} className="rounded-xl border border-border p-4"><dt className="font-medium">{a.name}</dt><dd className="text-[15px]">{a.tell}</dd><dd><Source d={d} k={a.src} /></dd></div>)}</dl>
          <p className="mt-3 text-sm">{d.diagnosis.note} <Source d={d} k={d.diagnosis.src} /></p>
        </Part>

        <Part show={has.treatments} id="treatments" title="Treatments">
          <StaticTable rows={treats} columns={TREAT_COLS} noun="treatments" scroll />
          {d.results.length > 0 && <h3 className="mt-8 font-semibold">What the trials measured</h3>}
          <div className="mt-3 grid gap-4 md:grid-cols-2">{d.results.map((x) => <Result key={x.title} d={d} r={x} />)}</div>
        </Part>

        <Part show={has.trials} id="trials" title="Trials">
          <h3 className="font-semibold">Open studies</h3>
          <p className="mb-3 mt-1 text-sm text-muted">As ClinicalTrials.gov listed them on 8 December 2026. Ask a specialist whether one fits.</p>
          <StaticTable rows={studyRows} columns={STUDY_COLS} noun="studies" scroll />
          <h3 className="mb-3 mt-8 font-semibold">What trials have found so far</h3>
          <StaticTable rows={trials} columns={TRIAL_COLS} noun="trials" scroll />
        </Part>

        <Part show={has.hospitals} id="hospitals" title="Hospitals">
          {d.clinics && <><h3 className="font-semibold">{d.clinics.title}</h3><p className="mb-3 mt-1 text-sm text-muted">{d.clinics.note} <Source d={d} k={d.clinics.src} /></p><StaticTable rows={d.clinics.rows.map((x) => ({ id: x.place, ...x }))} columns={CLINIC_COLS} noun="clinics" scroll /></>}
          <h3 className={`font-semibold ${d.clinics ? "mt-8" : ""}`}>Hospitals running studies</h3>
          <p className="mb-3 mt-1 text-sm text-muted">Named as recruiting on ClinicalTrials.gov on 8 December 2026, for this condition or a related one. This is not a ranking, and some sponsors do not name their hospitals.</p>
          <details className="rounded-xl border border-border p-4"><summary className="cursor-pointer font-semibold">Show all {siteRows.length} hospitals</summary><div className="mt-4"><StaticTable rows={siteRows} columns={SITE_COLS} noun="hospitals" scroll /></div></details>
        </Part>

        <Part show={has.family} id="family" title="Family and genetics">
          <dl className="grid gap-3 md:grid-cols-2">{d.family.map((f) => <div key={f.q} className="rounded-xl border border-border bg-card p-4"><dt className="font-semibold">{f.q}</dt><dd className="mt-1 text-[15px]">{f.a}</dd><dd><Source d={d} k={f.src} /></dd></div>)}</dl>
        </Part>

        <Part show={has.living} id="living" title="Living with it">
          <div className="grid gap-3 md:grid-cols-2">{d.living.map((l) => <div key={l.title} className="rounded-xl border border-border bg-card p-4"><h3 className="font-semibold">{l.title}</h3><p className="mt-1 text-[15px]">{l.text}</p><Source d={d} k={l.src} /></div>)}</div>
        </Part>

        <Part show={has.differ} id="differ" title="Where experts differ">
          <div className="space-y-4">
            {d.disputes.map((x) => (
              <div key={x.q} className="rounded-xl border border-border bg-card p-4">
                <h3 className="font-semibold">{x.q}</h3>
                <div className="mt-3 grid gap-3 md:grid-cols-2"><p className="rounded-lg bg-surface p-3 text-[15px]">{x.a}</p><p className="rounded-lg bg-surface p-3 text-[15px]">{x.b}</p></div>
                <p className="mt-3 text-[15px]">{x.now}</p>
                <p className="mt-2 flex flex-wrap gap-x-3">{x.srcs.map((k) => <Source key={k} d={d} k={k} />)}</p>
              </div>
            ))}
          </div>
        </Part>

        <Part show={has.ask} id="ask" title="Questions to ask">
          <div className="grid gap-4 md:grid-cols-3">
            {d.ask.map((a) => <div key={a.when} className="rounded-xl border border-border bg-card p-4"><h3 className="font-semibold">{a.when}</h3><ul className="mt-2 list-disc space-y-2 ps-5 text-[15px]">{a.qs.map((q) => <li key={q}>{q}</li>)}</ul></div>)}
          </div>
        </Part>

        <Part show={has.help} id="help" title="Find help">
          <ul className="grid gap-3 sm:grid-cols-2">
            {d.help.map((h) => <li key={h.url} className="rounded-xl border border-border bg-card p-4"><a href={h.url} rel="noopener" className="font-semibold underline">{h.name}</a><span className="ms-2 text-xs text-muted">{h.where}</span><p className="mt-1 text-[15px]">{h.what}</p></li>)}
          </ul>
        </Part>

        <Part show={has.history} id="history" title="How we got here">
          <ol className="max-w-3xl divide-y divide-border">{d.history.map((h) => <li key={h.year + h.text} className="grid grid-cols-[4rem_1fr] gap-3 py-2.5"><span className="font-semibold tabular-nums">{h.year}</span><span className="text-[15px]">{h.text} <Source d={d} k={h.src} /></span></li>)}</ol>
        </Part>

        <Part show={has.unknown} id="unknown" title="Not yet known">
          <ul className="max-w-3xl list-disc space-y-1.5 ps-5 text-[15px]">{d.unknowns.map((u) => <li key={u}>{u}</li>)}</ul>
        </Part>

        <Section id="all" title="Everything on this condition">
          {papers.length > 0 && <><h3 className="mb-3 font-semibold">Key papers</h3><StaticTable rows={papers} columns={PAPER_COLS} noun="papers" scroll /></>}
          <div className="mt-6 space-y-3">
            {sections.filter((s) => s.kind !== "paper" && s.kind !== "trial").map((s) => (
              <details key={s.kind} className="rounded-xl border border-border p-4"><summary className="cursor-pointer font-semibold">{s.title} ({s.items.length})</summary><div className="mt-4"><Records items={s.items} /></div></details>
            ))}
          </div>
          <p className="mt-4 text-sm"><Link href={routeFor(r.hub)} className="underline">The medical summary of {r.hub.name}, with its sources</Link></p>
        </Section>
        <p className="mt-10 text-sm text-muted">This page is information, not medical advice. Last checked {made?.generated ?? "8 December 2026"}.</p>
      </Container>
    </>
  );
}
