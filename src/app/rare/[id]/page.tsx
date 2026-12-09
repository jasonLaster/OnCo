import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { StaticTable, type StaticColumn, type StaticRow } from "@/components/filters/StaticTable";
import { Container, PageHeader, Section } from "@/components/ui";
import { DOSSIERS, type Dossier, type Src } from "@/data/rare/dossiers";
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

const NAV = [["urgent", "Get help now"], ["ages", "By age"], ["body", "In the body"], ["checks", "Check-ups"], ["diagnosis", "Diagnosis"], ["treatments", "Treatments"], ["trials", "Trials"], ["differ", "Where experts differ"], ["ask", "Questions to ask"], ["help", "Find help"], ["unknown", "Not yet known"], ["all", "Everything"]] as const;

export default async function RareDiseasePage({ params }: Props) {
  const { id } = await params;
  const r = rareDiseases().find((x) => x.slug === id);
  const d = DOSSIERS[id];
  if (!r || !d) notFound();
  const sections = rareSections(r);
  const of = (kind: string) => sections.find((s) => s.kind === kind)?.items ?? [];
  const sched = scheduleFor(id);

  const checks: StaticRow[] = (sched?.checks ?? []).map((c, i) => ({ id: String(i), organ: c.organ, test: { text: c.test, strong: true }, who: c.who, start: c.start, then: thenLabel(c) }));
  const treats: StaticRow[] = d.treatments.map((t) => ({ id: t.name, name: { text: t.name, strong: true, href: href(t.ref) }, use: t.use, shows: t.shows, watch: t.watch, standing: t.standing, src: ext(d.sources[t.src]) }));
  const trials: StaticRow[] = of("trial").flatMap((e) => (e.kind === "trial" ? [{ id: e.id, name: { text: e.name, strong: true, href: routeFor(e) }, status: TRIAL_STATUS[e.status ?? ""] ?? "Finished", phase: phaseLabel(e.phase), people: e.enrolled ?? "", found: e.tldr }] : []));
  const papers: StaticRow[] = of("paper").flatMap((e) => (e.kind === "paper" ? [{ id: e.id, year: e.year, name: { text: e.name, href: routeFor(e) }, found: e.tldr }] : []));
  const open = trials.filter((t) => t.status === "Recruiting").length;

  return (
    <>
      <PageHeader kicker={<Link href="/rare/" className="kicker hover:text-foreground">Rare diseases</Link>} title={r.hub.name} lede={r.hub.tldr} />
      <Container className="pb-16">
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
          {NAV.map(([k, label]) => <a key={k} href={`#${k}`} className="rounded-full border border-border px-3 py-1.5 text-sm hover:border-border-strong hover:bg-surface">{label}</a>)}
        </nav>

        <Section id="urgent" title="When to get help now">
          <ul className="divide-y divide-border rounded-xl border-2 border-accent bg-card">
            {d.urgent.map((u) => <li key={u.sign} className="p-4"><p className="font-semibold">{u.sign}</p><p className="mt-0.5 text-[15px]">{u.why}</p><Source d={d} k={u.src} /></li>)}
          </ul>
        </Section>

        <Section id="ages" title="What can happen, by age">
          <p className="mb-4 max-w-3xl text-sm text-muted">No one has everything here, and many people have only a few.</p>
          <ol className="relative ms-2 space-y-6 border-s-2 border-border ps-6">
            {d.ages.map((a) => (
              <li key={a.age} className="relative before:absolute before:-start-[31px] before:top-1.5 before:h-3 before:w-3 before:rounded-full before:bg-accent-solid">
                <p className="kicker">{a.age}</p>
                <p className="font-semibold">{a.ref && href(a.ref) ? <Link href={href(a.ref)!} className="hover:underline">{a.title}</Link> : a.title}</p>
                <p className="max-w-2xl text-[15px]">{a.text}</p>
                <Source d={d} k={a.src} />
              </li>
            ))}
          </ol>
        </Section>

        <Section id="body" title="What it can do in the body">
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
          <p className="mt-3 text-sm text-muted">Shares come from specialist clinics and registries, which see more severe cases, so they can overstate how common a feature is.</p>
        </Section>

        {sched && (
          <Section id="checks" title="Check-ups: what, and how often">
            <p className="mb-3 max-w-3xl text-sm text-muted">{sched.note} {Object.values(sched.sources).map((x) => <a key={x.url} href={x.url} rel="noopener" className="underline">{x.label}</a>)}</p>
            <StaticTable rows={checks} columns={CHECK_COLS} noun="checks" scroll />
          </Section>
        )}

        <Section id="diagnosis" title="How it is diagnosed">
          <p className="max-w-3xl text-[15px]">{d.diagnosis.intro}</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {d.diagnosis.groups.map((g) => (
              <div key={g.title} className="rounded-xl border border-border bg-card p-4"><h3 className="font-semibold">{g.title}</h3><ul className="mt-2 list-disc space-y-1 ps-5 text-[15px]">{g.items.map((i) => <li key={i}>{i}</li>)}</ul></div>
            ))}
          </div>
          <p className="mt-3 text-sm">{d.diagnosis.note} <Source d={d} k={d.diagnosis.src} /></p>
        </Section>

        <Section id="treatments" title="Treatments">
          <StaticTable rows={treats} columns={TREAT_COLS} noun="treatments" scroll />
          <h3 className="mt-8 font-semibold">What the trials measured</h3>
          <div className="mt-3 grid gap-4 md:grid-cols-2">{d.results.map((x) => <Result key={x.title} d={d} r={x} />)}</div>
        </Section>

        <Section id="trials" title="Trials">
          <p className="mb-3 text-sm text-muted">{open} recruiting, of {trials.length} listed, when checked on 8 December 2026. Ask a specialist whether one fits.</p>
          <StaticTable rows={trials} columns={TRIAL_COLS} noun="trials" scroll />
        </Section>

        <Section id="differ" title="Where experts differ">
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
        </Section>

        <Section id="ask" title="Questions to ask">
          <div className="grid gap-4 md:grid-cols-3">
            {d.ask.map((a) => <div key={a.when} className="rounded-xl border border-border bg-card p-4"><h3 className="font-semibold">{a.when}</h3><ul className="mt-2 list-disc space-y-2 ps-5 text-[15px]">{a.qs.map((q) => <li key={q}>{q}</li>)}</ul></div>)}
          </div>
        </Section>

        <Section id="help" title="Find help">
          <ul className="grid gap-3 sm:grid-cols-2">
            {d.help.map((h) => <li key={h.url} className="rounded-xl border border-border bg-card p-4"><a href={h.url} rel="noopener" className="font-semibold underline">{h.name}</a><span className="ms-2 text-xs text-muted">{h.where}</span><p className="mt-1 text-[15px]">{h.what}</p></li>)}
          </ul>
        </Section>

        <Section id="unknown" title="Not yet known">
          <ul className="max-w-3xl list-disc space-y-1.5 ps-5 text-[15px]">{d.unknowns.map((u) => <li key={u}>{u}</li>)}</ul>
        </Section>

        <Section id="all" title="Everything on this condition">
          <h3 className="mb-3 font-semibold">Key papers</h3>
          <StaticTable rows={papers} columns={PAPER_COLS} noun="papers" scroll />
          <div className="mt-6 space-y-3">
            {sections.filter((s) => s.kind !== "paper" && s.kind !== "trial").map((s) => (
              <details key={s.kind} className="rounded-xl border border-border p-4"><summary className="cursor-pointer font-semibold">{s.title} ({s.items.length})</summary><div className="mt-4"><Records items={s.items} /></div></details>
            ))}
          </div>
          <p className="mt-4 text-sm"><Link href={routeFor(r.hub)} className="underline">The medical summary of {r.hub.name}, with its sources</Link></p>
        </Section>
        <p className="mt-10 text-sm text-muted">This page is information, not medical advice. Last checked 8 December 2026.</p>
      </Container>
    </>
  );
}
