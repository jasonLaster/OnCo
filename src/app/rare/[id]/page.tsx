import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { Container, PageHeader, Section } from "@/components/ui";
import { pageMeta } from "@/lib/seo";
import { routeFor } from "@/lib/kinds";
import type { Entity } from "@/lib/schema";
import { rareDiseases, rareSections } from "@/lib/rare-diseases";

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

export default async function RareDiseasePage({ params }: Props) {
  const { id } = await params;
  const d = rareDiseases().find((x) => x.slug === id);
  if (!d) notFound();
  const sections = rareSections(d);
  return (
    <>
      <PageHeader kicker={<Link href="/rare/" className="kicker hover:text-foreground">Rare diseases</Link>} title={d.hub.name} lede={d.hub.tldr} />
      <Container className="pb-16">
        <nav aria-label="On this page" className="flex flex-wrap gap-2">
          {sections.map((s) => <a key={s.kind} href={`#${s.kind}`} className="rounded-full border border-border px-3 py-1 text-sm hover:underline">{s.title} ({s.items.length})</a>)}
        </nav>
        <Section title="In detail">
          <div lang="en" className="max-w-3xl space-y-3 text-[15px] leading-relaxed">
            {(d.hub.summary ?? "").split(/\n\n+/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <p className="mt-3 text-sm"><Link href={routeFor(d.hub)} className="underline">The full record, with its sources</Link></p>
        </Section>
        {sections.map((s) => (
          <Section key={s.kind} id={s.kind} title={s.title}>
            <ul className="grid gap-3 md:grid-cols-2">
              {s.items.map((e) => (
                <li key={e.id} className="rounded-lg border border-border p-4">
                  <Link href={routeFor(e)} className="font-medium hover:underline">{e.name}</Link>
                  {aboutDisease(e) && <p lang="en" className="mt-1 text-sm text-muted">{e.tldr}</p>}
                </li>
              ))}
            </ul>
          </Section>
        ))}
      </Container>
    </>
  );
}
