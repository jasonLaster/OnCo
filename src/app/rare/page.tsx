import Link from "next/link";
import { Container, PageHeader } from "@/components/ui";
import { pageMeta } from "@/lib/seo";
import { rareDiseases, rareSections } from "@/lib/rare-diseases";

export const metadata = pageMeta({ title: "Rare diseases", description: "A test of OnCo's structure on rare diseases.", path: "/rare/", noindex: true });

export default function RarePage() {
  return (
    <>
      <PageHeader title="Rare diseases" lede="A test: the structure built for cancers, applied to rare diseases that share their biology." />
      <Container className="pb-16">
        <ul className="grid gap-4 sm:grid-cols-2">
          {rareDiseases().map((d) => (
            <li key={d.slug} className="rounded-xl border border-border p-5">
              <Link href={`/rare/${d.slug}/`} className="text-lg font-semibold hover:underline">{d.hub.name}</Link>
              <p lang="en" className="mt-2 text-sm leading-relaxed">{d.hub.tldr}</p>
              <p className="mt-3 text-xs text-muted">{rareSections(d).reduce((n, s) => n + s.items.length, 0)} linked records</p>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
